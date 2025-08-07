import Razorpay from 'razorpay'
import crypto from 'crypto'

// Initialize Razorpay instance
export const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
})

// Verify Razorpay payment signature
export function verifyPaymentSignature({
  orderId,
  paymentId,
  signature,
  secret = process.env.RAZORPAY_KEY_SECRET!
}: {
  orderId: string
  paymentId: string
  signature: string
  secret?: string
}): boolean {
  const body = orderId + '|' + paymentId
  
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body.toString())
    .digest('hex')
    
  return expectedSignature === signature
}

// Format amount for Razorpay (convert to paise)
export function formatAmountForRazorpay(amount: number): number {
  return Math.round(amount * 100)
}

// Create Razorpay order
export async function createRazorpayOrder({
  amount,
  currency = 'INR',
  receipt,
  notes = {}
}: {
  amount: number // Amount in rupees
  currency?: string
  receipt: string
  notes?: Record<string, string>
}) {
  try {
    const order = await razorpay.orders.create({
      amount: formatAmountForRazorpay(amount),
      currency,
      receipt,
      notes
    })
    
    return order
  } catch (error) {
    console.error('Error creating Razorpay order:', error)
    throw error
  }
} 