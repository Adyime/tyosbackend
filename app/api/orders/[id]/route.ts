import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

// GET /api/orders/:id - Get order details for authenticated user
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

    // User can only view their own orders
    const order = await prisma.order.findFirst({
      where: {
        id: id,
        userId: session.user.id
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  take: 1,
                  orderBy: { sortOrder: 'asc' }
                }
              }
            }
          }
        },
        address: true,
        coupon: {
          select: {
            id: true,
            code: true,
            name: true,
            type: true,
            value: true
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

    // Convert image data to base64
    const orderWithFormattedImages = {
      ...order,
      items: order.items.map(item => ({
        ...item,
        product: {
          ...item.product,
          images: item.product.images.map(image => ({
            ...image,
            imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
          }))
        }
      }))
    }

    return NextResponse.json({ order: orderWithFormattedImages })
  } catch (error) {
    console.error("Error fetching order:", error)
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    )
  }
} 