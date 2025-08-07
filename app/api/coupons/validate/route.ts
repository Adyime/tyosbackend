import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

// POST /api/coupons/validate - Validate a coupon code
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
    const { code, orderAmount } = body

    if (!code) {
      return NextResponse.json(
        { error: "Coupon code is required" },
        { status: 400 }
      )
    }

    // Find the coupon
    const coupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase() }
    })

    if (!coupon) {
      return NextResponse.json(
        { error: "Invalid coupon code" },
        { status: 400 }
      )
    }

    // Check if coupon is active
    if (!coupon.isActive) {
      return NextResponse.json(
        { error: "This coupon is no longer active" },
        { status: 400 }
      )
    }

    // Check validity dates
    const now = new Date()
    if (coupon.startsAt && coupon.startsAt > now) {
      return NextResponse.json(
        { error: "This coupon is not yet valid" },
        { status: 400 }
      )
    }

    if (coupon.expiresAt && coupon.expiresAt < now) {
      return NextResponse.json(
        { error: "This coupon has expired" },
        { status: 400 }
      )
    }

    // Check usage limit
    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      return NextResponse.json(
        { error: "This coupon has reached its usage limit" },
        { status: 400 }
      )
    }

    // Check user usage limit
    if (coupon.userLimit) {
      const userUsageCount = await prisma.order.count({
        where: {
          userId: session.user.id,
          couponCode: coupon.code,
          status: {
            notIn: ['CANCELLED', 'REFUNDED']
          }
        }
      })

      if (userUsageCount >= coupon.userLimit) {
        return NextResponse.json(
          { error: `You have already used this coupon ${userUsageCount} time(s)` },
          { status: 400 }
        )
      }
    }

    // Check minimum amount
    if (coupon.minimumAmount && orderAmount < Number(coupon.minimumAmount)) {
      return NextResponse.json(
        { error: `Minimum order amount of ₹${coupon.minimumAmount} required` },
        { status: 400 }
      )
    }

    // Calculate discount
    let discountAmount = 0
    if (coupon.type === 'PERCENTAGE') {
      discountAmount = (orderAmount * Number(coupon.value)) / 100
      
      // Apply maximum discount limit if set
      if (coupon.maximumDiscount && discountAmount > Number(coupon.maximumDiscount)) {
        discountAmount = Number(coupon.maximumDiscount)
      }
    } else {
      discountAmount = Number(coupon.value)
      
      // Ensure discount doesn't exceed order amount
      if (discountAmount > orderAmount) {
        discountAmount = orderAmount
      }
    }

    return NextResponse.json({
      coupon: {
        id: coupon.id,
        code: coupon.code,
        name: coupon.name,
        description: coupon.description,
        discountType: coupon.type,
        discountValue: Number(coupon.value),
        discountAmount: discountAmount
      },
      message: "Coupon is valid"
    })
  } catch (error) {
    console.error("Error validating coupon:", error)
    return NextResponse.json(
      { error: "Failed to validate coupon" },
      { status: 500 }
    )
  }
} 