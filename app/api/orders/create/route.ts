import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { createRazorpayOrder } from "@/lib/razorpay"

// Generate unique order number
function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36)
  const randomStr = Math.random().toString(36).substring(2, 5).toUpperCase()
  return `ORD-${timestamp}-${randomStr}`
}

// POST /api/orders/create - Create a new order
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { items, addressId, couponId, totalAmount } = body

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "No items in order" },
        { status: 400 }
      )
    }

    if (!addressId) {
      return NextResponse.json(
        { error: "Delivery address is required" },
        { status: 400 }
      )
    }

    // Fetch and validate address
    const address = await prisma.address.findFirst({
      where: {
        id: addressId,
        userId: session.user.id
      }
    })

    if (!address) {
      return NextResponse.json(
        { error: "Invalid address" },
        { status: 400 }
      )
    }

    // Validate products and calculate totals
    let subtotal = 0
    const orderItems = []

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId }
      })

      if (!product) {
        return NextResponse.json(
          { error: `Product ${item.productId} not found` },
          { status: 400 }
        )
      }

      if (!product.isActive) {
        return NextResponse.json(
          { error: `Product ${product.name} is not available` },
          { status: 400 }
        )
      }

      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Only ${product.stock} units of ${product.name} available` },
          { status: 400 }
        )
      }

      const itemTotal = Number(product.price) * item.quantity
      subtotal += itemTotal

      orderItems.push({
        productId: product.id,
        quantity: item.quantity,
        price: product.price,
        total: itemTotal
      })
    }

    // Calculate tax (18% GST)
    const taxAmount = subtotal * 0.18
    const shippingCost = 0 // Free shipping

    // Apply coupon if provided
    let discountAmount = 0
    let coupon = null

    if (couponId) {
      coupon = await prisma.coupon.findUnique({
        where: { id: couponId }
      })

      if (!coupon || !coupon.isActive) {
        return NextResponse.json(
          { error: "Invalid coupon" },
          { status: 400 }
        )
      }

      // Calculate discount
      if (coupon.type === 'PERCENTAGE') {
        discountAmount = (subtotal * Number(coupon.value)) / 100
        
        if (coupon.maximumDiscount && discountAmount > Number(coupon.maximumDiscount)) {
          discountAmount = Number(coupon.maximumDiscount)
        }
      } else {
        discountAmount = Number(coupon.value)
        
        if (discountAmount > subtotal) {
          discountAmount = subtotal
        }
      }
    }

    // Calculate final total
    const calculatedTotal = subtotal + taxAmount + shippingCost - discountAmount

    // Verify total matches
    if (Math.abs(calculatedTotal - totalAmount) > 0.01) {
      return NextResponse.json(
        { error: "Total amount mismatch" },
        { status: 400 }
      )
    }

    const orderNumber = generateOrderNumber()

    // Create Razorpay order
    const razorpayOrder = await createRazorpayOrder({
      amount: calculatedTotal,
      receipt: orderNumber,
      notes: {
        orderNumber,
        userId: session.user.id
      }
    })

    // Create order in database
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: session.user.id,
        addressId,
        status: 'PENDING',
        subtotal,
        taxAmount,
        shippingCost,
        discountAmount,
        total: calculatedTotal,
        currency: 'INR',
        couponCode: coupon?.code,
        
        // Copy address details for record keeping
        shippingName: address.name,
        shippingEmail: address.email,
        shippingPhone: address.phone || '',
        shippingAddress: `${address.addressLine1}${address.addressLine2 ? ', ' + address.addressLine2 : ''}`,
        shippingCity: address.city,
        shippingState: address.state,
        shippingCountry: address.country,
        shippingZip: address.postalCode,
        
        // Billing same as shipping for now
        billingName: address.name,
        billingEmail: address.email,
        billingPhone: address.phone || '',
        billingAddress: `${address.addressLine1}${address.addressLine2 ? ', ' + address.addressLine2 : ''}`,
        billingCity: address.city,
        billingState: address.state,
        billingCountry: address.country,
        billingZip: address.postalCode,
        
        items: {
          create: orderItems
        }
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    })

    // Create payment record
    await prisma.payment.create({
      data: {
        orderId: order.id,
        razorpayOrderId: razorpayOrder.id,
        amount: calculatedTotal,
        currency: 'INR',
        status: 'created'
      }
    })

    // Update product stock
    for (const item of orderItems) {
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity
          }
        }
      })
    }

    // Update coupon usage if used
    if (coupon) {
      await prisma.coupon.update({
        where: { id: coupon.id },
        data: {
          usageCount: {
            increment: 1
          }
        }
      })
    }

    // Create notification for admin
    await prisma.notification.create({
      data: {
        type: 'orders',
        title: 'New Order Received',
        message: `Order #${orderNumber} placed by ${session.user.email}`,
        priority: 'high',
        targetId: order.id,
        actionUrl: `/admin/orders/${order.id}`
      }
    })

    return NextResponse.json({
      order,
      razorpayOrderId: razorpayOrder.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      message: "Order created successfully"
    }, { status: 201 })
  } catch (error) {
    console.error("Error creating order:", error)
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    )
  }
} 