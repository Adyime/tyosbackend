import { NextRequest, NextResponse } from "next/server"
import { shiprocketService } from "@/lib/shiprocket"

// GET /api/shiprocket/config - Get Shiprocket configuration
export async function GET(request: NextRequest) {
  try {
    console.log("Getting Shiprocket configuration...")
    
    // Check if credentials are configured
    const emailSet = !!process.env.SHIPROCKET_EMAIL
    const passwordSet = !!process.env.SHIPROCKET_PASSWORD
    
    return NextResponse.json({
      success: true,
      config: {
        credentialsConfigured: emailSet && passwordSet,
        email: emailSet ? process.env.SHIPROCKET_EMAIL : null,
        pickupLocation: 'Home', // Your current pickup location
        integrationActive: emailSet && passwordSet
      },
      message: emailSet && passwordSet ? 
        "Shiprocket integration is active" : 
        "Shiprocket credentials not configured"
    })
  } catch (error) {
    console.error("Shiprocket config error:", error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}

// POST /api/shiprocket/config - Test Shiprocket configuration
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body
    
    if (action === 'test-connection') {
      console.log("Testing Shiprocket connection...")
      
      // Test with sample order data
      const testOrder = shiprocketService.formatOrderForShiprocket({
        id: 'test-config-' + Date.now(),
        orderNumber: 'CONFIG-TEST-' + Date.now(),
        subtotal: 100,
        shippingName: 'Test Customer',
        shippingEmail: 'test@example.com',
        shippingPhone: '9876543210',
        shippingAddress: 'Test Address',
        shippingCity: 'Mumbai',
        shippingState: 'Maharashtra',
        shippingCountry: 'India',
        shippingZip: '400001',
        createdAt: new Date().toISOString(),
        items: [{
          productId: 'test-product',
          quantity: 1,
          price: 100,
          product: {
            name: 'Test Product',
            sku: 'TEST-001'
          }
        }]
      })
      
      return NextResponse.json({
        success: true,
        testOrder,
        message: "Configuration test completed",
        note: "This formatted order data would be sent to Shiprocket"
      })
    }
    
    return NextResponse.json({
      success: false,
      error: "Invalid action"
    }, { status: 400 })
  } catch (error) {
    console.error("Shiprocket config test error:", error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
} 