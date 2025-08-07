import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

// GET /api/addresses/:id - Get a single address
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    const address = await prisma.address.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!address) {
      return NextResponse.json(
        { error: "Address not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ address })
  } catch (error) {
    console.error("Error fetching address:", error)
    return NextResponse.json(
      { error: "Failed to fetch address" },
      { status: 500 }
    )
  }
}

// PUT /api/addresses/:id - Update an address
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    const body = await request.json()
    const {
      name,
      phone,
      email,
      addressLine1,
      addressLine2,
      city,
      state,
      country,
      postalCode,
      isDefault
    } = body

    // Check if address belongs to user
    const existingAddress = await prisma.address.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!existingAddress) {
      return NextResponse.json(
        { error: "Address not found" },
        { status: 404 }
      )
    }

    // If this is set as default, unset other default addresses
    if (isDefault && !existingAddress.isDefault) {
      await prisma.address.updateMany({
        where: {
          userId: session.user.id,
          isDefault: true,
          id: { not: params.id }
        },
        data: {
          isDefault: false
        }
      })
    }

    // Update the address
    const address = await prisma.address.update({
      where: { id: params.id },
      data: {
        name,
        phone,
        email,
        addressLine1,
        addressLine2,
        city,
        state,
        country,
        postalCode,
        isDefault
      }
    })

    return NextResponse.json({
      address,
      message: "Address updated successfully"
    })
  } catch (error) {
    console.error("Error updating address:", error)
    return NextResponse.json(
      { error: "Failed to update address" },
      { status: 500 }
    )
  }
}

// DELETE /api/addresses/:id - Delete an address
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    // Check if address belongs to user
    const address = await prisma.address.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!address) {
      return NextResponse.json(
        { error: "Address not found" },
        { status: 404 }
      )
    }

    // Check if address is being used in any orders
    const ordersCount = await prisma.order.count({
      where: {
        addressId: params.id
      }
    })

    if (ordersCount > 0) {
      return NextResponse.json(
        { error: "Cannot delete address as it is associated with orders" },
        { status: 400 }
      )
    }

    // Delete the address
    await prisma.address.delete({
      where: { id: params.id }
    })

    // If this was the default address, set another one as default
    if (address.isDefault) {
      const firstAddress = await prisma.address.findFirst({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' }
      })

      if (firstAddress) {
        await prisma.address.update({
          where: { id: firstAddress.id },
          data: { isDefault: true }
        })
      }
    }

    return NextResponse.json({
      message: "Address deleted successfully"
    })
  } catch (error) {
    console.error("Error deleting address:", error)
    return NextResponse.json(
      { error: "Failed to delete address" },
      { status: 500 }
    )
  }
} 