import { NextRequest, NextResponse } from "next/server"
import { shiprocketService } from "@/lib/shiprocket"

// POST /api/shiprocket/test-shipment - Test complete Shiprocket order + shipment creation
export async function POST(request: NextRequest) {
  try {
    console.log("Testing complete Shiprocket integration (order + shipment)...")
    
    // Test with realistic order data
    const testOrderData = {
      id: 'test-shipment-' + Date.now(),
      orderNumber: 'TEST-SHIP-' + Date.now(),
      subtotal: 2000,
      shippingName: 'Aditya Rawat',
      shippingEmail: 'rawat.aditya002@gmail.com',
      shippingPhone: '9958626705',
      shippingAddress: 'Ghaziabad C-163',
      shippingCity: 'Ghaziabad',
      shippingState: 'UttarPradesh',
      shippingCountry: 'India',
      shippingZip: '201010',
      billingName: 'Aditya Rawat',
      billingEmail: 'rawat.aditya002@gmail.com',
      billingPhone: '9958626705',
      billingAddress: 'Ghaziabad C-163',
      billingCity: 'Ghaziabad',
      billingState: 'UttarPradesh',
      billingCountry: 'India',
      billingZip: '201010',
      paymentMethod: 'razorpay',
      createdAt: new Date().toISOString(),
      items: [
        {
          productId: 'test-product-1',
          quantity: 1,
          price: 2000,
          product: {
            name: 'Test Football Shoes',
            sku: 'TEST-SHOES-001'
          }
        }
      ]
    }

    console.log("Test order data:", JSON.stringify(testOrderData, null, 2))

    // Try to create the complete shipment (order + courier assignment)
    const response = await shiprocketService.createShipmentForOrder(testOrderData)
    
    console.log("Complete response:", JSON.stringify(response, null, 2))

    return NextResponse.json({
      success: true,
      message: "Test shipment process completed",
      result: response,
      hasTracking: !!(response.awb_code),
      hasCourier: !!(response.courier_name),
      testOrderData
    })
  } catch (error) {
    console.error("Shiprocket test shipment error:", error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      details: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
} 