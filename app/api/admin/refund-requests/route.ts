import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { RefundRequestStatus, RefundRequestType } from "@prisma/client"

// GET /api/admin/refund-requests - Get all refund requests (admin only)
export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const search = searchParams.get('search')

    const skip = (page - 1) * limit

    const where: any = {
      ...(status && { status: status as RefundRequestStatus }),
      ...(type && { type: type as RefundRequestType })
    }

    // Add search functionality
    if (search) {
      where.OR = [
        {
          order: {
            orderNumber: {
              contains: search,
              mode: 'insensitive'
            }
          }
        },
        {
          user: {
            name: {
              contains: search,
              mode: 'insensitive'
            }
          }
        },
        {
          user: {
            email: {
              contains: search,
              mode: 'insensitive'
            }
          }
        },
        {
          reason: {
            contains: search,
            mode: 'insensitive'
          }
        }
      ]
    }

    // Get all refund requests with pagination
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