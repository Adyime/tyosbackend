import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

// GET /api/refund-requests/:id - Get refund request details for authenticated user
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

    // User can only view their own refund requests
    const refundRequest = await prisma.refundRequest.findFirst({
      where: {
        id: id,
        userId: session.user.id
      },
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

// PUT /api/refund-requests/:id - Update refund request (only description allowed for users)
export async function PUT(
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
    const body = await request.json()
    const { description } = body

    // Check if refund request exists and belongs to user
    const existingRequest = await prisma.refundRequest.findFirst({
      where: {
        id: id,
        userId: session.user.id
      }
    })

    if (!existingRequest) {
      return NextResponse.json(
        { error: "Refund request not found" },
        { status: 404 }
      )
    }

    // Only allow updates if status is still PENDING
    if (existingRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: "Cannot update refund request that is no longer pending" },
        { status: 400 }
      )
    }

    // Update only the description
    const updatedRequest = await prisma.refundRequest.update({
      where: { id },
      data: { description },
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
        }
      }
    })

    return NextResponse.json({ 
      refundRequest: updatedRequest,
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

// DELETE /api/refund-requests/:id - Cancel refund request (only if pending)
export async function DELETE(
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

    // Check if refund request exists and belongs to user
    const existingRequest = await prisma.refundRequest.findFirst({
      where: {
        id: id,
        userId: session.user.id
      }
    })

    if (!existingRequest) {
      return NextResponse.json(
        { error: "Refund request not found" },
        { status: 404 }
      )
    }

    // Only allow deletion if status is still PENDING
    if (existingRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: "Cannot cancel refund request that is no longer pending" },
        { status: 400 }
      )
    }

    // Delete the refund request (cascade will handle items)
    await prisma.refundRequest.delete({
      where: { id }
    })

    return NextResponse.json({ 
      message: "Refund request cancelled successfully" 
    })
  } catch (error) {
    console.error("Error cancelling refund request:", error)
    return NextResponse.json(
      { error: "Failed to cancel refund request" },
      { status: 500 }
    )
  }
}