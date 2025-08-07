import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { RefundRequestStatus } from "@prisma/client"

// GET /api/admin/refund-requests/:id - Get refund request details (admin only)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      )
    }

    const { id } = await params

    const refundRequest = await prisma.refundRequest.findUnique({
      where: { id },
      include: {
        order: {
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
            }
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        items: {
          include: {
            orderItem: {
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
            }
          }
        },
        admin: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    if (!refundRequest) {
      return NextResponse.json(
        { error: "Refund request not found" },
        { status: 404 }
      )
    }

    // Convert image data to base64
    const refundRequestWithFormattedImages = {
      ...refundRequest,
      order: {
        ...refundRequest.order,
        items: refundRequest.order.items.map(item => ({
          ...item,
          product: {
            ...item.product,
            images: item.product.images.map(image => ({
              ...image,
              imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
            }))
          }
        }))
      },
      items: refundRequest.items.map(item => ({
        ...item,
        orderItem: {
          ...item.orderItem,
          product: {
            ...item.orderItem.product,
            images: item.orderItem.product.images.map(image => ({
              ...image,
              imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
            }))
          }
        }
      }))
    }

    return NextResponse.json({ refundRequest: refundRequestWithFormattedImages })
  } catch (error) {
    console.error("Error fetching refund request:", error)
    return NextResponse.json(
      { error: "Failed to fetch refund request" },
      { status: 500 }
    )
  }
}

// PUT /api/admin/refund-requests/:id - Update refund request status (admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      )
    }

    const { id } = await params
    const body = await request.json()
    const { 
      status, 
      adminNotes, 
      refundedAmount, 
      refundTransactionId,
      updateOrderStatus
    } = body

    // Validate status
    if (!Object.values(RefundRequestStatus).includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      )
    }

    // Check if refund request exists
    const existingRequest = await prisma.refundRequest.findUnique({
      where: { id },
      include: { order: true }
    })

    if (!existingRequest) {
      return NextResponse.json(
        { error: "Refund request not found" },
        { status: 404 }
      )
    }

    // Prepare update data
    const updateData: any = {
      status: status as RefundRequestStatus,
      adminId: session.user.id,
      adminNotes,
      processedAt: new Date(),
      ...(refundedAmount && { refundedAmount: parseFloat(refundedAmount) }),
      ...(refundTransactionId && { refundTransactionId })
    }

    // Start transaction to update both refund request and potentially order
    const result = await prisma.$transaction(async (tx) => {
      // Update refund request
      const updatedRequest = await tx.refundRequest.update({
        where: { id },
        data: updateData,
        include: {
          order: {
            include: {
              items: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      slug: true
                    }
                  }
                }
              }
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          },
          items: {
            include: {
              orderItem: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      slug: true
                    }
                  }
                }
              }
            }
          },
          admin: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      })

      // Update order status if specified
      if (updateOrderStatus && (status === 'APPROVED' || status === 'COMPLETED')) {
        const newOrderStatus = existingRequest.type === 'CANCELLATION' ? 'CANCELLED' : 'REFUNDED'
        await tx.order.update({
          where: { id: existingRequest.orderId },
          data: { status: newOrderStatus }
        })
      }

      // Create notification for user
      await tx.notification.create({
        data: {
          type: 'orders',
          title: `Refund Request ${status}`,
          message: `Your ${existingRequest.type.toLowerCase()} request for order #${existingRequest.order.orderNumber} has been ${status.toLowerCase()}`,
          priority: 'high',
          targetId: existingRequest.orderId,
          actionUrl: `/orders/${existingRequest.orderId}`
        }
      })

      return updatedRequest
    })

    return NextResponse.json({ 
      refundRequest: result,
      message: "Refund request updated successfully" 
    })
  } catch (error) {
    console.error("Error updating refund request:", error)
    return NextResponse.json(
      { error: "Failed to update refund request" },
      { status: 500 }
    )
  }
}