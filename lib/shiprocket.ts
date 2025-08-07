interface ShiprocketAuthResponse {
  token: string;
}

interface ShiprocketOrderRequest {
  order_id: string;
  order_date: string;
  pickup_location: string;
  billing_customer_name: string;
  billing_last_name: string;
  billing_address: string;
  billing_city: string;
  billing_pincode: string;
  billing_state: string;
  billing_country: string;
  billing_email: string;
  billing_phone: string;
  shipping_is_billing: boolean;
  shipping_customer_name?: string;
  shipping_last_name?: string;
  shipping_address?: string;
  shipping_city?: string;
  shipping_pincode?: string;
  shipping_state?: string;
  shipping_country?: string;
  shipping_email?: string;
  shipping_phone?: string;
  order_items: Array<{
    name: string;
    sku: string;
    units: number;
    selling_price: number;
  }>;
  payment_method: string;
  sub_total: number;
  length: number;
  breadth: number;
  height: number;
  weight: number;
}

interface ShiprocketOrderResponse {
  order_id?: number;
  shipment_id?: number;
  status?: string;
  status_code?: number;
  onboarding_completed_now?: boolean;
  awb_code?: string;
  courier_company_id?: number;
  courier_name?: string;
  // Error response fields
  message?: string;
  data?: {
    data?: Array<{
      phone_verified: number;
      id: number;
      pickup_location: string;
      address: string;
      address_2: string;
      city: string;
      email: string;
      phone: string;
      seller_name: string;
      state: string;
      country: string;
      status: number;
      pin_code: string;
      lat: string;
      long: string;
      warehouse_code: string | null;
    }>;
  };
}

interface ShiprocketTrackingResponse {
  tracking_data: {
    track_status: number;
    shipment_status: string;
    shipment_track: Array<{
      date: string;
      status: string;
      activity: string;
      location: string;
    }>;
    awb_code: string;
    courier_name: string;
  };
}

interface ShiprocketShipmentResponse {
  awb_code?: string;
  awb?: string;
  courier_name?: string;
  courier_company_id?: number;
  shipment_id?: number;
  status?: string;
  message?: string;
}

interface OrderForShipment {
  id: string;
  orderNumber: string;
  subtotal: number;
  shippingName: string;
  shippingEmail: string;
  shippingPhone?: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingCountry: string;
  shippingZip: string;
  billingName?: string;
  billingEmail?: string;
  billingPhone?: string;
  billingAddress?: string;
  billingCity?: string;
  billingState?: string;
  billingCountry?: string;
  billingZip?: string;
  paymentMethod?: string;
  createdAt: string;
  items: Array<{
    productId: string;
    quantity: number;
    price: number;
    product?: {
      name?: string;
      sku?: string;
    };
  }>;
}

class ShiprocketService {
  private baseUrl = 'https://apiv2.shiprocket.in/v1/external';
  private token: string | null = null;
  private tokenExpiry: number | null = null;

  /**
   * Authenticate with Shiprocket API
   */
  private async authenticate(): Promise<string> {
    if (this.token && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      return this.token;
    }

    const response = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: process.env.SHIPROCKET_EMAIL,
        password: process.env.SHIPROCKET_PASSWORD,
      }),
    });

    if (!response.ok) {
      throw new Error(`Shiprocket authentication failed: ${response.statusText}`);
    }

    const data: ShiprocketAuthResponse = await response.json();
    this.token = data.token;
    // Token typically expires in 10 days, we'll refresh after 9 days
    this.tokenExpiry = Date.now() + (9 * 24 * 60 * 60 * 1000);
    
    return this.token;
  }

  /**
   * Make authenticated API request to Shiprocket
   */
  private async makeRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await this.authenticate();

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Shiprocket API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  }

  /**
   * Create a shipment order in Shiprocket
   */
  async createOrder(orderData: ShiprocketOrderRequest): Promise<ShiprocketOrderResponse> {
    return this.makeRequest<ShiprocketOrderResponse>('/orders/create/adhoc', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  }

  /**
   * Create shipment for an existing order (assigns courier and tracking)
   */
  async createShipment(orderId: number): Promise<ShiprocketShipmentResponse> {
    return this.makeRequest('/orders/create/forward-shipment', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId
      }),
    });
  }

  /**
   * Assign courier to shipment (final step to get tracking)
   */
  async assignCourier(shipmentId: number): Promise<ShiprocketShipmentResponse> {
    return this.makeRequest(`/orders/assign/awb`, {
      method: 'POST',
      body: JSON.stringify({
        shipment_id: shipmentId
      }),
    });
  }

  /**
   * Get tracking information for a shipment
   */
  async getTracking(awbCode: string): Promise<ShiprocketTrackingResponse> {
    return this.makeRequest<ShiprocketTrackingResponse>(`/courier/track/awb/${awbCode}`);
  }

  /**
   * Convert our order format to Shiprocket format
   */
  formatOrderForShiprocket(order: OrderForShipment): ShiprocketOrderRequest {
    // Calculate package dimensions (you may want to make this configurable)
    const packageWeight = Math.max(0.5, order.items.length * 0.2); // Minimum 0.5kg, 0.2kg per item
    const packageDimensions = {
      length: 20, // cm
      breadth: 15, // cm  
      height: 10, // cm
    };

    // Split billing name into first and last name
    const billingNameParts = order.billingName?.split(' ') || [''];
    const billingFirstName = billingNameParts[0] || '';
    const billingLastName = billingNameParts.slice(1).join(' ') || '';

    // Split shipping name into first and last name
    const shippingNameParts = order.shippingName?.split(' ') || [''];
    const shippingFirstName = shippingNameParts[0] || '';
    const shippingLastName = shippingNameParts.slice(1).join(' ') || '';

    const shippingIsBilling = order.shippingAddress === order.billingAddress;

    return {
      order_id: order.orderNumber,
      order_date: new Date(order.createdAt).toISOString().split('T')[0],
      pickup_location: 'Home', // Updated to match your Shiprocket account
      billing_customer_name: billingFirstName,
      billing_last_name: billingLastName,
      billing_address: order.billingAddress || order.shippingAddress,
      billing_city: order.billingCity || order.shippingCity,
      billing_pincode: order.billingZip || order.shippingZip,
      billing_state: order.billingState || order.shippingState,
      billing_country: order.billingCountry || order.shippingCountry,
      billing_email: order.billingEmail || order.shippingEmail,
      billing_phone: order.billingPhone || order.shippingPhone || '',
      shipping_is_billing: shippingIsBilling,
      ...(shippingIsBilling ? {} : {
        shipping_customer_name: shippingFirstName,
        shipping_last_name: shippingLastName,
        shipping_address: order.shippingAddress,
        shipping_city: order.shippingCity,
        shipping_pincode: order.shippingZip,
        shipping_state: order.shippingState,
        shipping_country: order.shippingCountry,
        shipping_email: order.shippingEmail,
        shipping_phone: order.shippingPhone || '',
      }),
             order_items: order.items.map((item) => ({
        name: item.product?.name || 'Product',
        sku: item.product?.sku || item.productId,
        units: item.quantity,
        selling_price: parseFloat(item.price.toString()),
      })),
      payment_method: order.paymentMethod === 'razorpay' ? 'Prepaid' : 'COD',
      sub_total: parseFloat(order.subtotal.toString()),
      length: packageDimensions.length,
      breadth: packageDimensions.breadth,
      height: packageDimensions.height,
      weight: packageWeight,
    };
  }

  /**
   * Create shipment for confirmed order (creates order + assigns courier)
   */
  async createShipmentForOrder(order: OrderForShipment): Promise<ShiprocketOrderResponse> {
    try {
      console.log(`Creating Shiprocket order for ${order.orderNumber}`);
      
      // Step 1: Create order in Shiprocket
      const shiprocketOrder = this.formatOrderForShiprocket(order);
      const orderResponse = await this.createOrder(shiprocketOrder);
      
      console.log(`Shiprocket order created:`, orderResponse);
      
      // Check if order creation was successful
      if (orderResponse.message && orderResponse.message.includes('Wrong Pickup location')) {
        throw new Error(`Pickup location error: ${orderResponse.message}`);
      }
      
            // Step 2: Create shipment (assign courier and tracking)
      if (orderResponse.order_id) {
        console.log(`Creating shipment for Shiprocket order ID: ${orderResponse.order_id}`);
        
        try {
          const shipmentResponse = await this.createShipment(orderResponse.order_id);
          console.log(`Shipment created:`, shipmentResponse);
          
          // Step 3: Assign courier if shipment was created
          if (shipmentResponse.shipment_id) {
            console.log(`Assigning courier for shipment ID: ${shipmentResponse.shipment_id}`);
            
            try {
              const courierResponse = await this.assignCourier(shipmentResponse.shipment_id);
              console.log(`Courier assigned:`, courierResponse);
              
              // Merge all responses
              return {
                ...orderResponse,
                ...shipmentResponse,
                ...courierResponse,
                awb_code: courierResponse.awb_code || courierResponse.awb || shipmentResponse.awb_code || shipmentResponse.awb,
                courier_name: courierResponse.courier_name || shipmentResponse.courier_name || (courierResponse.courier_company_id ? String(courierResponse.courier_company_id) : undefined)
              };
            } catch (courierError) {
              console.warn(`Courier assignment failed, but shipment was created:`, courierError);
              // Return shipment response even if courier assignment fails
              return {
                ...orderResponse,
                ...shipmentResponse,
                awb_code: shipmentResponse.awb_code || shipmentResponse.awb,
                courier_name: shipmentResponse.courier_name || (shipmentResponse.courier_company_id ? String(shipmentResponse.courier_company_id) : undefined)
              };
            }
          }
          
          // Return shipment response if no shipment ID
          return {
            ...orderResponse,
            ...shipmentResponse,
            awb_code: shipmentResponse.awb_code || shipmentResponse.awb,
            courier_name: shipmentResponse.courier_name || (shipmentResponse.courier_company_id ? String(shipmentResponse.courier_company_id) : undefined)
          };
        } catch (shipmentError) {
          console.warn(`Shipment creation failed, but order was created:`, shipmentError);
          // Return order response even if shipment fails
          return orderResponse;
        }
      }
      
      return orderResponse;
    } catch (error) {
      console.error(`Failed to create Shiprocket shipment for order ${order.orderNumber}:`, error);
      throw error;
    }
  }
}

// Export singleton instance
export const shiprocketService = new ShiprocketService();

// Export types for use in other files
export type {
  ShiprocketOrderRequest,
  ShiprocketOrderResponse,
  ShiprocketTrackingResponse,
  ShiprocketShipmentResponse,
}; 