import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { shiprocketService } from "@/lib/shiprocket"

// GET /api/orders/[id]/tracking - Get tracking information for an order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params
    const orderId = id

    // Find the order
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: session.user.id
      }
    })

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      )
    }

    // Check if order has tracking number
    if (!order.trackingNumber) {
      return NextResponse.json({
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status
        },
        tracking: null,
        message: "Tracking not available yet"
      })
    }

    // Get tracking information from Shiprocket
    try {
      const trackingData = await shiprocketService.getTracking(order.trackingNumber)
      
      return NextResponse.json({
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          trackingNumber: order.trackingNumber,
          shippingMethod: order.shippingMethod
        },
        tracking: trackingData.tracking_data,
        message: "Tracking information retrieved successfully"
      })
    } catch (trackingError) {
      console.error(`Failed to get tracking for order ${order.orderNumber}:`, trackingError)
      
      return NextResponse.json({
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          trackingNumber: order.trackingNumber,
          shippingMethod: order.shippingMethod
        },
        tracking: null,
        message: "Failed to retrieve tracking information"
      }, { status: 500 })
    }
  } catch (error) {
    console.error("Error getting order tracking:", error)
    return NextResponse.json(
      { error: "Failed to get tracking information" },
      { status: 500 }
    )
  }
} 