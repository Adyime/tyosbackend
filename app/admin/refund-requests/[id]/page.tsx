"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { 
  ArrowLeftIcon,
  UserIcon,
  PackageIcon,
  CreditCardIcon,
  CalendarIcon,
  DollarSignIcon,
  FileTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface RefundRequest {
  id: string
  type: string
  status: string
  reason: string
  description?: string
  requestedAmount: number
  refundedAmount?: number
  refundMethod?: string
  refundTransactionId?: string
  adminNotes?: string
  createdAt: string
  processedAt?: string
  user: {
    id: string
    name: string
    email: string
    phone?: string
  }
  order: {
    id: string
    orderNumber: string
    total: number
    status: string
    createdAt: string
    items: Array<{
      id: string
      quantity: number
      price: number
      total: number
      product: {
        id: string
        name: string
        slug: string
        images: Array<{
          id: string
          imageData: string
        }>
      }
    }>
  }
  items?: Array<{
    id: string
    quantity: number
    refundAmount: number
    orderItem: {
      id: string
      quantity: number
      price: number
      total: number
      product: {
        id: string
        name: string
        slug: string
      }
    }
  }>
  admin?: {
    id: string
    name: string
    email: string
  }
}

export default function RefundRequestDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const requestId = params.id as string
  
  const [refundRequest, setRefundRequest] = useState<RefundRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  
  // Form state for admin actions
  const [formData, setFormData] = useState({
    status: "",
    adminNotes: "",
    refundedAmount: "",
    refundTransactionId: "",
    updateOrderStatus: true
  })

  useEffect(() => {
    fetchRefundRequest()
  }, [requestId])

  useEffect(() => {
    if (refundRequest) {
      setFormData({
        status: refundRequest.status,
        adminNotes: refundRequest.adminNotes || "",
        refundedAmount: refundRequest.refundedAmount?.toString() || refundRequest.requestedAmount.toString(),
        refundTransactionId: refundRequest.refundTransactionId || "",
        updateOrderStatus: true
      })
    }
  }, [refundRequest])

  const fetchRefundRequest = async () => {
    try {
      const response = await fetch(`/api/admin/refund-requests/${requestId}`, {
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include"
      })

      if (response.ok) {
        const data = await response.json()
        setRefundRequest(data.refundRequest)
      } else {
        toast.error("Refund request not found")
        router.push("/admin/refund-requests")
      }
    } catch (error) {
      console.error("Error fetching refund request:", error)
      toast.error("Failed to load refund request")
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async () => {
    if (!refundRequest) return

    setUpdating(true)
    try {
      const response = await fetch(`/api/admin/refund-requests/${requestId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          status: formData.status,
          adminNotes: formData.adminNotes,
          refundedAmount: formData.refundedAmount ? parseFloat(formData.refundedAmount) : undefined,
          refundTransactionId: formData.refundTransactionId,
          updateOrderStatus: formData.updateOrderStatus
        })
      })

      if (response.ok) {
        const data = await response.json()
        setRefundRequest(data.refundRequest)
        toast.success("Refund request updated successfully")
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || "Failed to update refund request")
      }
    } catch (error) {
      console.error("Error updating refund request:", error)
      toast.error("Failed to update refund request")
    } finally {
      setUpdating(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'completed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'refund':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'cancellation':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded" />
          <Skeleton className="h-8 w-48" />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-40 w-full" />
              </CardContent>
            </Card>
          </div>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-24" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!refundRequest) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Refund request not found</h3>
        <p className="text-gray-600 mb-4">The refund request you're looking for doesn't exist.</p>
        <Link href="/admin/refund-requests">
          <Button>Back to Refund Requests</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/refund-requests">
          <Button variant="outline" size="sm">
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            {refundRequest.type} Request
            <Badge className={getStatusColor(refundRequest.status)}>
              {refundRequest.status}
            </Badge>
            <Badge className={getTypeColor(refundRequest.type)}>
              {refundRequest.type}
            </Badge>
          </h1>
          <p className="text-gray-600 mt-1">
            Request ID: {refundRequest.id}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Request Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileTextIcon className="h-5 w-5" />
                Request Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Reason</label>
                <p className="mt-1 text-gray-900">{refundRequest.reason}</p>
              </div>
              
              {refundRequest.description && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Description</label>
                  <p className="mt-1 text-gray-900">{refundRequest.description}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Requested Amount</label>
                  <p className="mt-1 text-lg font-semibold text-gray-900">
                    {formatCurrency(refundRequest.requestedAmount)}
                  </p>
                </div>
                
                {refundRequest.refundMethod && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Preferred Refund Method</label>
                    <p className="mt-1 text-gray-900 capitalize">
                      {refundRequest.refundMethod.replace('_', ' ')}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Request Date</label>
                  <p className="mt-1 text-gray-900">
                    {new Date(refundRequest.createdAt).toLocaleString()}
                  </p>
                </div>
                
                {refundRequest.processedAt && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Processed Date</label>
                    <p className="mt-1 text-gray-900">
                      {new Date(refundRequest.processedAt).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>

              {refundRequest.refundedAmount && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Refunded Amount</label>
                  <p className="mt-1 text-lg font-semibold text-green-600">
                    {formatCurrency(refundRequest.refundedAmount)}
                  </p>
                </div>
              )}

              {refundRequest.refundTransactionId && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Refund Transaction ID</label>
                  <p className="mt-1 text-gray-900 font-mono text-sm">
                    {refundRequest.refundTransactionId}
                  </p>
                </div>
              )}

              {refundRequest.adminNotes && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Admin Notes</label>
                  <p className="mt-1 text-gray-900">{refundRequest.adminNotes}</p>
                </div>
              )}

              {refundRequest.admin && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Processed By</label>
                  <p className="mt-1 text-gray-900">
                    {refundRequest.admin.name} ({refundRequest.admin.email})
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PackageIcon className="h-5 w-5" />
                Order Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Order Number</label>
                  <p className="mt-1 font-mono text-gray-900">#{refundRequest.order.orderNumber}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700">Order Total</label>
                  <p className="mt-1 text-lg font-semibold text-gray-900">
                    {formatCurrency(refundRequest.order.total)}
                  </p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700">Order Status</label>
                  <Badge className="mt-1">
                    {refundRequest.order.status}
                  </Badge>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Order Date</label>
                <p className="mt-1 text-gray-900">
                  {new Date(refundRequest.order.createdAt).toLocaleString()}
                </p>
              </div>

              {/* Order Items */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-3 block">Order Items</label>
                <div className="space-y-3">
                  {refundRequest.order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                      <div className="w-16 h-16 bg-white rounded flex-shrink-0">
                        {item.product.images?.[0] ? (
                          <Image
                            src={item.product.images[0].imageData}
                            alt={item.product.name}
                            width={64}
                            height={64}
                            className="w-full h-full object-cover rounded"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <PackageIcon className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{item.product.name}</h4>
                        <p className="text-sm text-gray-600">
                          Quantity: {item.quantity} × {formatCurrency(item.price)}
                        </p>
                        <p className="text-sm font-semibold text-gray-900">
                          Total: {formatCurrency(item.total)}
                        </p>
                      </div>
                      {refundRequest.items?.find(refundItem => refundItem.orderItem.id === item.id) && (
                        <div className="text-right">
                          <Badge variant="secondary">
                            Refund Request
                          </Badge>
                          <p className="text-sm text-gray-600 mt-1">
                            Qty: {refundRequest.items.find(refundItem => refundItem.orderItem.id === item.id)?.quantity}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserIcon className="h-5 w-5" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 text-gray-900">{refundRequest.user.name}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 text-gray-900">{refundRequest.user.email}</p>
                </div>
                
                {refundRequest.user.phone && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Phone</label>
                    <p className="mt-1 text-gray-900">{refundRequest.user.phone}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Admin Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Admin Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Status
                </label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="APPROVED">Approved</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                    <SelectItem value="PROCESSING">Processing</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.status === 'APPROVED' || formData.status === 'PROCESSING' || formData.status === 'COMPLETED' ? (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Refund Amount
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.refundedAmount}
                    onChange={(e) => setFormData(prev => ({ ...prev, refundedAmount: e.target.value }))}
                    placeholder="Enter refund amount"
                  />
                </div>
              ) : null}

              {formData.status === 'COMPLETED' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Transaction ID
                  </label>
                  <Input
                    value={formData.refundTransactionId}
                    onChange={(e) => setFormData(prev => ({ ...prev, refundTransactionId: e.target.value }))}
                    placeholder="Enter refund transaction ID"
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Admin Notes
                </label>
                <Textarea
                  value={formData.adminNotes}
                  onChange={(e) => setFormData(prev => ({ ...prev, adminNotes: e.target.value }))}
                  placeholder="Add notes about this refund request..."
                  rows={4}
                />
              </div>

              {(formData.status === 'APPROVED' || formData.status === 'COMPLETED') && (
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="updateOrderStatus"
                    checked={formData.updateOrderStatus}
                    onChange={(e) => setFormData(prev => ({ ...prev, updateOrderStatus: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                  />
                  <label htmlFor="updateOrderStatus" className="text-sm text-gray-700">
                    Update order status to {refundRequest.type === 'CANCELLATION' ? 'CANCELLED' : 'REFUNDED'}
                  </label>
                </div>
              )}

              <Separator />

              <Button 
                onClick={handleStatusUpdate}
                disabled={updating || formData.status === refundRequest.status}
                className="w-full"
              >
                {updating ? "Updating..." : "Update Request"}
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href={`/admin/orders/${refundRequest.order.id}`}>
                <Button variant="outline" className="w-full justify-start">
                  <PackageIcon className="h-4 w-4 mr-2" />
                  View Order Details
                </Button>
              </Link>
              <Link href={`/admin/users/${refundRequest.user.id}`}>
                <Button variant="outline" className="w-full justify-start">
                  <UserIcon className="h-4 w-4 mr-2" />
                  View Customer Profile
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}