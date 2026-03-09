import React, { useState } from 'react';
import { X, CreditCard, DollarSign, CheckCircle, Lock, User, Mail, MapPin } from 'lucide-react';

const CheckoutModal = ({ isOpen, onClose, cart, subtotal, tax, total, currentUser }) => {
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [cardDetails, setCardDetails] = useState({
        number: '',
        expiry: '',
        cvv: '',
        name: ''
    });
    const [customerInfo, setCustomerInfo] = useState({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        address: currentUser?.address || '',
        phone: currentUser?.phone || ''
    });
    const [processing, setProcessing] = useState(false);
    const [success, setSuccess] = useState(false);
    const [orderDetails, setOrderDetails] = useState(null);

    if (!isOpen) return null;

    const handleCustomerInput = (e) => {
        const { name, value } = e.target;
        setCustomerInfo(prev => ({ ...prev, [name]: value }));
    };

    const handleCardInput = (e) => {
        const { name, value } = e.target;

        if (name === 'number') {
            const formatted = value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
            setCardDetails(prev => ({ ...prev, [name]: formatted.slice(0, 19) }));
        }
        else if (name === 'expiry') {
            let formatted = value.replace(/\D/g, '');
            if (formatted.length >= 2) {
                formatted = formatted.slice(0, 2) + '/' + formatted.slice(2, 4);
            }
            setCardDetails(prev => ({ ...prev, [name]: formatted }));
        }
        else if (name === 'cvv') {
            setCardDetails(prev => ({ ...prev, [name]: value.replace(/\D/g, '').slice(0, 4) }));
        }
        else {
            setCardDetails(prev => ({ ...prev, [name]: value }));
        }
    };

    const generateOrderId = () => {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substr(2, 6).toUpperCase();
        return `ORD-${timestamp.toString(36).toUpperCase()}-${random}`;
    };

    const validateForm = () => {
        if (!customerInfo.name || !customerInfo.email || !customerInfo.address) {
            alert('Please fill in all required customer information');
            return false;
        }

        if (paymentMethod === 'card') {
            if (!cardDetails.number || !cardDetails.expiry || !cardDetails.cvv || !cardDetails.name) {
                alert('Please fill all card details');
                return false;
            }
            if (cardDetails.number.replace(/\s/g, '').length !== 16) {
                alert('Please enter a valid 16-digit card number');
                return false;
            }
        }

        return true;
    };

    const handlePayment = async () => {
        if (!validateForm()) return;

        setProcessing(true);

        try {
            const orderId = generateOrderId();

            const orderData = {
                orderId: orderId,
                userId: currentUser?.id || 'guest',
                customerName: customerInfo.name,
                customerEmail: customerInfo.email,
                items: cart.map(item => ({
                    productId: item.id,
                    name: item.name,
                    price: parseFloat(item.price),
                    quantity: item.quantity,
                    total: parseFloat(item.price) * item.quantity
                })),
                subtotal: subtotal,
                tax: tax,
                total: total,
                paymentMethod: paymentMethod,
                shippingAddress: customerInfo.address,
                notes: `Phone: ${customerInfo.phone || 'Not provided'}`
            };

            const response = await fetch('http://localhost:5000/api/sales/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData)
            });

            const result = await response.json();

            if (result.success) {
                if (paymentMethod === 'card') {
                    await fetch('http://localhost:5000/api/sales/update-payment', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            saleId: result.saleId,
                            paymentStatus: 'completed',
                            orderStatus: 'confirmed'
                        })
                    });
                }

                sessionStorage.removeItem('cart');

                setOrderDetails({
                    orderId: orderId,
                    saleId: result.saleId,
                    paymentId: result.paymentId
                });

                setSuccess(true);

                setTimeout(() => {
                    onClose();
                    window.location.reload();
                }, 5000);

            } else {
                throw new Error(result.message);
            }

        } catch (error) {
            console.error('Payment failed:', error);
            alert(`Payment failed: ${error.message}`);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-800">Checkout</h2>
                        {!success && (
                            <button
                                onClick={onClose}
                                className="text-gray-500 hover:text-gray-700"
                                disabled={processing}
                            >
                                <X className="h-6 w-6" />
                            </button>
                        )}
                    </div>

                    {success ? (
                        <div className="text-center py-8">
                            <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-6" />
                            <h3 className="text-2xl font-bold text-gray-800 mb-4">Payment Successful!</h3>
                            <p className="text-gray-600 mb-2">
                                Your order has been placed successfully.
                            </p>
                            <p className="text-gray-600 mb-6">
                                Order ID: <span className="font-mono font-bold">{orderDetails?.orderId}</span>
                            </p>

                            <div className="bg-green-50 p-4 rounded-lg mb-6">
                                <p className="text-green-800 mb-2">
                                    A confirmation email has been sent to <strong>{customerInfo.email}</strong>
                                </p>
                                <p className="text-green-800 text-sm">
                                    You will be redirected to the homepage in 5 seconds...
                                </p>
                            </div>

                            <div className="flex space-x-4">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={() => {
                                        window.location.href = `/orders/${orderDetails?.orderId}`;
                                    }}
                                    className="flex-1 py-3 bg-pink-600 text-white rounded-lg hover:bg-pink-700"
                                >
                                    View Order Details
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="mb-8">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Order Summary</h3>
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="space-y-2">
                                        {cart.map((item, index) => (
                                            <div key={index} className="flex justify-between">
                                                <span className="text-gray-600">
                                                    {item.name} × {item.quantity}
                                                </span>
                                                <span className="font-medium">
                                                    LKR {(parseFloat(item.price) * item.quantity).toLocaleString('en-US', {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2
                                                    })}
                                                </span>
                                            </div>
                                        ))}
                                        <div className="border-t pt-2 mt-2">
                                            <div className="flex justify-between text-gray-600">
                                                <span>Subtotal</span>
                                                <span>LKR {subtotal.toLocaleString('en-US', {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2
                                                })}</span>
                                            </div>
                                            <div className="flex justify-between text-gray-600">
                                                <span>Tax (10%)</span>
                                                <span>LKR {tax.toLocaleString('en-US', {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2
                                                })}</span>
                                            </div>
                                            <div className="flex justify-between text-lg font-bold mt-2">
                                                <span>Total</span>
                                                <span>LKR {total.toLocaleString('en-US', {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2
                                                })}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-8">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                                    <User className="h-5 w-5 mr-2" />
                                    Customer Information
                                </h3>
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Name *
                                            </label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={customerInfo.name}
                                                onChange={handleCustomerInput}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                placeholder="Enter your full name"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Email *
                                            </label>
                                            <div className="flex items-center">
                                                <Mail className="h-4 w-4 text-gray-400 mr-2" />
                                                <input
                                                    type="email"
                                                    name="email"
                                                    value={customerInfo.email}
                                                    onChange={handleCustomerInput}
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                                                    placeholder="Enter your email"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Phone Number
                                            </label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={customerInfo.phone}
                                                onChange={handleCustomerInput}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                placeholder="Enter your phone number"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="text-sm font-medium text-gray-700 mb-1 flex items-center">
                                                <MapPin className="h-4 w-4 mr-2" />
                                                Shipping Address *
                                            </label>
                                            <textarea
                                                name="address"
                                                value={customerInfo.address}
                                                onChange={handleCustomerInput}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                rows="3"
                                                placeholder="Enter your complete shipping address"
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-8">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Method</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                    <button
                                        onClick={() => setPaymentMethod('cash')}
                                        className={`p-4 border-2 rounded-lg flex items-center justify-center ${paymentMethod === 'cash'
                                                ? 'border-pink-500 bg-pink-50'
                                                : 'border-gray-300 hover:border-gray-400'
                                            }`}
                                        disabled={processing}
                                    >
                                        <DollarSign className="h-6 w-6 mr-3" />
                                        <div className="text-left">
                                            <div className="font-medium">Cash on Delivery</div>
                                            <div className="text-sm text-gray-500">Pay when you receive</div>
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => setPaymentMethod('card')}
                                        className={`p-4 border-2 rounded-lg flex items-center justify-center ${paymentMethod === 'card'
                                                ? 'border-pink-500 bg-pink-50'
                                                : 'border-gray-300 hover:border-gray-400'
                                            }`}
                                        disabled={processing}
                                    >
                                        <CreditCard className="h-6 w-6 mr-3" />
                                        <div className="text-left">
                                            <div className="font-medium">Credit/Debit Card</div>
                                            <div className="text-sm text-gray-500">Secure payment</div>
                                        </div>
                                    </button>
                                </div>

                                {paymentMethod === 'card' && (
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <h4 className="font-medium text-gray-800 mb-4">Card Details</h4>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                                    Card Number
                                                </label>
                                                <input
                                                    type="text"
                                                    name="number"
                                                    value={cardDetails.number}
                                                    onChange={handleCardInput}
                                                    placeholder="1234 5678 9012 3456"
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                    disabled={processing}
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Expiry Date
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="expiry"
                                                        value={cardDetails.expiry}
                                                        onChange={handleCardInput}
                                                        placeholder="MM/YY"
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                        disabled={processing}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        CVV
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="cvv"
                                                        value={cardDetails.cvv}
                                                        onChange={handleCardInput}
                                                        placeholder="123"
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                        disabled={processing}
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                                    Cardholder Name
                                                </label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={cardDetails.name}
                                                    onChange={handleCardInput}
                                                    placeholder="John Doe"
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                                                    disabled={processing}
                                                />
                                            </div>
                                        </div>
                                        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                                            <p className="text-sm text-blue-700">
                                                This is a demo payment. No real money will be charged.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center text-sm text-gray-600 mb-6">
                                <Lock className="h-4 w-4 mr-2" />
                                <span>Your payment is secure and encrypted</span>
                            </div>

                            <div className="mb-6">
                                <label className="flex items-center text-sm text-gray-700">
                                    <input
                                        type="checkbox"
                                        className="mr-2 h-4 w-4 text-pink-600"
                                        defaultChecked
                                        disabled={processing}
                                    />
                                    I agree to the terms and conditions and privacy policy
                                </label>
                            </div>

                            <div className="flex space-x-4">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                                    disabled={processing}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handlePayment}
                                    disabled={processing}
                                    className="flex-1 py-3 bg-pink-600 text-white rounded-lg hover:bg-pink-700 flex items-center justify-center"
                                >
                                    {processing ? (
                                        <>
                                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                                            Processing...
                                        </>
                                    ) : (
                                        `Pay LKR ${total.toLocaleString('en-US', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2
                                        })}`
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CheckoutModal;