import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

// GET /api/cart - Get user's cart items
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

    const cartItems = await prisma.cartItem.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        product: {
          include: {
            images: {
              take: 1,
              orderBy: { sortOrder: 'asc' }
            },
            category: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Format cart items with images
    const formattedCartItems = cartItems.map(item => ({
      id: `${item.productId}-${Date.now()}`, // Unique cart item ID
      productId: item.productId,
      name: item.product.name,
      price: Number(item.product.price),
      quantity: item.quantity,
      image: item.product.images[0] ? 
        `data:image/jpeg;base64,${Buffer.from(item.product.images[0].imageData).toString('base64')}` : 
        null,
      slug: item.product.slug,
      stock: item.product.stock,
      maxQuantity: item.product.stock,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        price: item.product.price,
        stock: item.product.stock,
        category: item.product.category,
        images: item.product.images.map(img => ({
          ...img,
          imageData: `data:image/jpeg;base64,${Buffer.from(img.imageData).toString('base64')}`
        }))
      }
    }))

    // Calculate totals
    const totalItems = formattedCartItems.reduce((sum, item) => sum + item.quantity, 0)
    const totalAmount = formattedCartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)

    return NextResponse.json({
      items: formattedCartItems,
      totalItems,
      totalAmount,
      isEmpty: formattedCartItems.length === 0
    })
  } catch (error) {
    console.error("Error fetching cart:", error)
    return NextResponse.json(
      { error: "Failed to fetch cart" },
      { status: 500 }
    )
  }
}

// POST /api/cart - Add item to cart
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
    const { productId, quantity = 1 } = body

    if (!productId) {
      return NextResponse.json(
        { error: "Product ID is required" },
        { status: 400 }
      )
    }

    // Validate product exists and is active
    const product = await prisma.product.findUnique({
      where: { id: productId }
    })

    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      )
    }

    if (!product.isActive) {
      return NextResponse.json(
        { error: "Product is not available" },
        { status: 400 }
      )
    }

    if (quantity <= 0) {
      return NextResponse.json(
        { error: "Quantity must be greater than 0" },
        { status: 400 }
      )
    }

    if (quantity > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} items available in stock` },
        { status: 400 }
      )
    }

    // Check if item already exists in cart
    const existingCartItem = await prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId: session.user.id,
          productId: productId
        }
      }
    })

    if (existingCartItem) {
      const newQuantity = existingCartItem.quantity + quantity
      
      if (newQuantity > product.stock) {
        return NextResponse.json(
          { error: `Cannot add more items. Maximum ${product.stock} available` },
          { status: 400 }
        )
      }

      // Update existing item
      await prisma.cartItem.update({
        where: {
          id: existingCartItem.id
        },
        data: {
          quantity: newQuantity
        }
      })
    } else {
      // Create new cart item
      await prisma.cartItem.create({
        data: {
          userId: session.user.id,
          productId: productId,
          quantity: quantity
        }
      })
    }

    return NextResponse.json({
      message: "Item added to cart successfully"
    })
  } catch (error) {
    console.error("Error adding to cart:", error)
    return NextResponse.json(
      { error: "Failed to add item to cart" },
      { status: 500 }
    )
  }
}

// PUT /api/cart - Update cart item quantity
export async function PUT(request: NextRequest) {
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
    const { productId, quantity } = body

    if (!productId) {
      return NextResponse.json(
        { error: "Product ID is required" },
        { status: 400 }
      )
    }

    if (quantity < 0) {
      return NextResponse.json(
        { error: "Quantity cannot be negative" },
        { status: 400 }
      )
    }

    // Find cart item
    const cartItem = await prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId: session.user.id,
          productId: productId
        }
      },
      include: {
        product: true
      }
    })

    if (!cartItem) {
      return NextResponse.json(
        { error: "Item not found in cart" },
        { status: 404 }
      )
    }

    if (quantity === 0) {
      // Remove item from cart
      await prisma.cartItem.delete({
        where: {
          id: cartItem.id
        }
      })
    } else {
      // Validate quantity against stock
      if (quantity > cartItem.product.stock) {
        return NextResponse.json(
          { error: `Maximum ${cartItem.product.stock} items available` },
          { status: 400 }
        )
      }

      // Update quantity
      await prisma.cartItem.update({
        where: {
          id: cartItem.id
        },
        data: {
          quantity: quantity
        }
      })
    }

    return NextResponse.json({
      message: quantity === 0 ? "Item removed from cart" : "Cart updated successfully"
    })
  } catch (error) {
    console.error("Error updating cart:", error)
    return NextResponse.json(
      { error: "Failed to update cart" },
      { status: 500 }
    )
  }
}

// DELETE /api/cart - Clear entire cart
export async function DELETE(request: NextRequest) {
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

    await prisma.cartItem.deleteMany({
      where: {
        userId: session.user.id
      }
    })

    return NextResponse.json({
      message: "Cart cleared successfully"
    })
  } catch (error) {
    console.error("Error clearing cart:", error)
    return NextResponse.json(
      { error: "Failed to clear cart" },
      { status: 500 }
    )
  }
} 