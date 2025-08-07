import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { RefundRequestType, RefundRequestStatus } from "@prisma/client"

// GET /api/refund-requests - Get all refund requests for authenticated user
export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status')
    const type = searchParams.get('type')

    const skip = (page - 1) * limit

    const where = {
      userId: session.user.id,
      ...(status && { status: status as RefundRequestStatus }),
      ...(type && { type: type as RefundRequestType })
    }

    // Get user's refund requests with pagination
    const [refundRequests, total] = await Promise.all([
      prisma.refundRequest.findMany({
        where,
        include: {
          order: {
            include: {
              items: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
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
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.refundRequest.count({ where })
    ])

    // Convert image data to base64
    const refundRequestsWithFormattedImages = refundRequests.map(request => ({
      ...request,
      order: {
        ...request.order,
        items: request.order.items.map(item => ({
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
    }))

    return NextResponse.json({
      refundRequests: refundRequestsWithFormattedImages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error("Error fetching refund requests:", error)
    return NextResponse.json(
      { error: "Failed to fetch refund requests" },
      { status: 500 }
    )
  }
}

// POST /api/refund-requests - Create a new refund request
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
    const { 
      orderId, 
      type, 
      reason, 
      description, 
      requestedAmount,
      refundMethod,
      items // Array of { orderItemId, quantity, refundAmount }
    } = body

    // Validate required fields
    if (!orderId || !type || !reason || !requestedAmount) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Verify the order belongs to the user
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: session.user.id
      },
      include: {
        items: true,
        refundRequests: true
      }
    })

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      )
    }

    // Check if order status allows refund requests
    if (!['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status)) {
      return NextResponse.json(
        { error: "Order status does not allow refund requests" },
        { status: 400 }
      )
    }

    // Check if there's already a pending refund request for this order
    const existingPendingRequest = order.refundRequests.find(
      req => req.status === 'PENDING'
    )

    if (existingPendingRequest) {
      return NextResponse.json(
        { error: "There is already a pending refund request for this order" },
        { status: 400 }
      )
    }

    // Validate requested amount doesn't exceed order total
    if (parseFloat(requestedAmount) > parseFloat(order.total.toString())) {
      return NextResponse.json(
        { error: "Requested amount cannot exceed order total" },
        { status: 400 }
      )
    }

    // Validate type enum
    if (!['REFUND', 'CANCELLATION'].includes(type)) {
      return NextResponse.json(
        { error: "Invalid request type" },
        { status: 400 }
      )
    }

    // Create the refund request
    const refundRequest = await prisma.refundRequest.create({
      data: {
        orderId,
        userId: session.user.id,
        type: type,
        reason,
        description,
        requestedAmount: parseFloat(requestedAmount),
        refundMethod,
        items: items ? {
          create: items.map((item: any) => ({
            orderItemId: item.orderItemId,
            quantity: item.quantity,
            refundAmount: parseFloat(item.refundAmount)
          }))
        } : undefined
      },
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

    // Create a notification for admins
    await prisma.notification.create({
      data: {
        type: 'orders',
        title: 'New Refund Request',
        message: `New ${type.toLowerCase()} request for order #${order.orderNumber}`,
        priority: 'high',
        targetId: refundRequest.id,
        actionUrl: `/admin/refund-requests/${refundRequest.id}`
      }
    })

    return NextResponse.json({ 
      refundRequest,
      message: "Refund request created successfully" 
    }, { status: 201 })
  } catch (error) {
    console.error("Error creating refund request:", error)
    console.error("Error details:", {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      code: (error as any)?.code,
      meta: (error as any)?.meta
    })
    return NextResponse.json(
      { 
        error: "Failed to create refund request",
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}