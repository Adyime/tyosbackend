import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { verifyPaymentSignature } from "@/lib/razorpay"
import { shiprocketService } from "@/lib/shiprocket"

// POST /api/orders/verify-payment - Verify Razorpay payment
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
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body

    // Validate required fields
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Missing payment details" },
        { status: 400 }
      )
    }

    // Verify signature
    const isValidSignature = verifyPaymentSignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature
    })

    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 }
      )
    }

    // Find the order with items and product details
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: session.user.id
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      )
    }

    // Update payment record
    await prisma.payment.updateMany({
      where: {
        orderId: order.id,
        razorpayOrderId
      },
      data: {
        razorpayPaymentId,
        razorpaySignature,
        status: 'paid',
        updatedAt: new Date()
      }
    })

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CONFIRMED',
        paymentMethod: 'razorpay',
        paymentId: razorpayPaymentId
      }
    })

    // Clear user's cart
    await prisma.cartItem.deleteMany({
      where: {
        userId: session.user.id
      }
    })

    // Create notification for admin
    await prisma.notification.create({
      data: {
        type: 'orders',
        title: 'Payment Received',
        message: `Payment confirmed for Order #${order.orderNumber}`,
        priority: 'high',
        targetId: order.id,
        actionUrl: `/admin/orders/${order.id}`
      }
    })

    // 🚀 SHIPROCKET INTEGRATION: Create shipment automatically
    let shiprocketResponse = null;
    console.log(`🚀 [SHIPROCKET] Starting integration for order ${order.orderNumber}`);
    
    // Check if Shiprocket credentials are configured
    if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) {
      console.error("❌ [SHIPROCKET] Missing credentials! Please set SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in environment variables");
    } else {
      console.log(`✅ [SHIPROCKET] Credentials found for: ${process.env.SHIPROCKET_EMAIL}`);
    }
    
    try {
      // Create the shipment data with the updated order information
      const shipmentOrder = {
        id: order.id,
        orderNumber: order.orderNumber,
        subtotal: parseFloat(order.subtotal.toString()),
        shippingName: order.shippingName,
        shippingEmail: order.shippingEmail,
        shippingPhone: order.shippingPhone || undefined,
        shippingAddress: order.shippingAddress,
        shippingCity: order.shippingCity,
        shippingState: order.shippingState,
        shippingCountry: order.shippingCountry,
        shippingZip: order.shippingZip,
        billingName: order.billingName || undefined,
        billingEmail: order.billingEmail || undefined,
        billingPhone: order.billingPhone || undefined,
        billingAddress: order.billingAddress || undefined,
        billingCity: order.billingCity || undefined,
        billingState: order.billingState || undefined,
        billingCountry: order.billingCountry || undefined,
        billingZip: order.billingZip || undefined,
        paymentMethod: 'razorpay',
        createdAt: order.createdAt.toISOString(),
        items: order.items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          price: parseFloat(item.price.toString()),
          product: item.product ? {
            name: item.product.name,
            sku: item.product.sku || undefined
          } : undefined
        }))
      };
      
      console.log(`📦 [SHIPROCKET] Sending order data:`, JSON.stringify(shipmentOrder, null, 2));
      
      shiprocketResponse = await shiprocketService.createShipmentForOrder(shipmentOrder);
      
      console.log(`✅ [SHIPROCKET] Response received:`, JSON.stringify(shiprocketResponse, null, 2));
      
      // Check if Shiprocket response contains an error
      if (shiprocketResponse.message && shiprocketResponse.message.includes('Wrong Pickup location')) {
        console.error(`❌ [SHIPROCKET] Pickup location error: ${shiprocketResponse.message}`);
        console.log(`📍 [SHIPROCKET] Available pickup locations:`, shiprocketResponse.data);
        throw new Error(`Pickup location error: ${shiprocketResponse.message}`);
      }
      
      // Check if we have a valid shipment response with tracking
      if (shiprocketResponse.awb_code) {
        console.log(`✅ [SHIPROCKET] Full shipment created with tracking!`);
        // Update order with Shiprocket details
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'SHIPPED',
            trackingNumber: shiprocketResponse.awb_code,
            shippingMethod: shiprocketResponse.courier_name || 'Shiprocket'
          }
        });

        console.log(`🎉 [SHIPROCKET] Order ${order.orderNumber} fully shipped! Tracking: ${shiprocketResponse.awb_code}`);
      } else if (shiprocketResponse.order_id) {
        console.log(`⚠️ [SHIPROCKET] Order created but no tracking yet. Order ID: ${shiprocketResponse.order_id}`);
        // Update order to PROCESSING (order created but not shipped)
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'PROCESSING',
            shippingMethod: 'Shiprocket'
          }
        });

        console.log(`📦 [SHIPROCKET] Order ${order.orderNumber} created in Shiprocket. Manual shipping required.`);
      } else {
        console.error(`❌ [SHIPROCKET] Invalid response - no order ID or tracking:`, shiprocketResponse);
        throw new Error(`Invalid Shiprocket response: ${shiprocketResponse.message || 'No order or tracking information'}`);
      }
    } catch (shiprocketError) {
      console.error(`❌ [SHIPROCKET] Failed to create shipment for order ${order.orderNumber}:`, shiprocketError);
      console.error(`❌ [SHIPROCKET] Error details:`, shiprocketError instanceof Error ? shiprocketError.stack : shiprocketError);
      // Don't fail the payment verification if Shiprocket fails
      // Just log the error and continue
    }

    // TODO: Send order confirmation email to customer

    return NextResponse.json({
      message: "Payment verified successfully",
      orderId: order.id,
      orderNumber: order.orderNumber,
      shiprocketStatus: (shiprocketResponse && (shiprocketResponse.awb_code || shiprocketResponse.shipment_id)) ? 'success' : 'failed',
      shiprocket: {
        success: !!(shiprocketResponse && (shiprocketResponse.awb_code || shiprocketResponse.shipment_id)),
        trackingNumber: shiprocketResponse?.awb_code || null,
        courier: shiprocketResponse?.courier_name || null,
        message: shiprocketResponse ? 
          (shiprocketResponse.awb_code ? "Shipment created successfully" : shiprocketResponse.message) :
          "Shiprocket integration failed"
      }
    })
  } catch (error) {
    console.error("Error verifying payment:", error)
    return NextResponse.json(
      { error: "Failed to verify payment" },
      { status: 500 }
    )
  }
} 