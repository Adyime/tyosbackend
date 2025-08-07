import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { shiprocketService } from "@/lib/shiprocket"

// GET /api/admin/orders/[id]/tracking - Get tracking information for an order (admin)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const orderId = id

    // Find the order
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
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

    // Check if order has tracking number
    if (!order.trackingNumber) {
      return NextResponse.json({
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          user: order.user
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
          shippingMethod: order.shippingMethod,
          user: order.user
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
          shippingMethod: order.shippingMethod,
          user: order.user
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