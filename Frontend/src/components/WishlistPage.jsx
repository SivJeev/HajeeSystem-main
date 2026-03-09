import React from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../AppContext';
import { Heart, Trash2, ShoppingCart, ArrowLeft, HeartOff } from 'lucide-react';

const WishlistPage = () => {
  const { 
    wishlist, 
    removeFromWishlist, 
    addToCart,
    moveToCart,
    isInWishlist
  } = useAppContext();

  const handleAddToCart = (product) => {
    addToCart(product);
    removeFromWishlist(product.id);
  };

  if (wishlist.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center">
            <HeartOff className="h-24 w-24 text-gray-300 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-gray-700 mb-4">Your wishlist is empty</h2>
            <p className="text-gray-500 mb-8">Save items you love for later!</p>
            <Link
              to="/"
              className="inline-flex items-center px-6 py-3 bg-pink-600 text-white font-medium rounded-lg hover:bg-pink-700 transition-colors"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Start Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">My Wishlist</h1>
            <p className="text-gray-600 mt-2">{wishlist.length} items saved</p>
          </div>
          <Link
            to="/"
            className="flex items-center text-pink-600 hover:text-pink-800 font-medium"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Continue Shopping
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {wishlist.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="relative">
                <img
                  src={item.image || '/api/placeholder/300/300'}
                  alt={item.name}
                  className="w-full h-48 object-cover"
                />
                <button
                  onClick={() => removeFromWishlist(item.id)}
                  className="absolute top-3 right-3 bg-white p-2 rounded-full shadow hover:bg-red-50 text-red-600"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </button>
                {item.onSale && (
                  <span className="absolute top-3 left-3 bg-red-500 text-white px-2 py-1 text-xs font-bold rounded">
                    SALE
                  </span>
                )}
              </div>

              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-800">{item.name}</h3>
                </div>
                
                <p className="text-sm text-gray-500 mb-3">{item.category}</p>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="text-lg font-bold text-pink-600">
                    ${item.price.toFixed(2)}
                  </div>
                  {item.originalPrice && (
                    <div className="text-sm text-gray-400 line-through">
                      ${item.originalPrice.toFixed(2)}
                    </div>
                  )}
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => handleAddToCart(item)}
                    className="flex-1 bg-pink-600 text-white py-2 px-4 rounded-lg hover:bg-pink-700 transition-colors flex items-center justify-center"
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Add to Cart
                  </button>
                  <button
                    onClick={() => moveToCart(item)}
                    className="flex-1 border border-pink-600 text-pink-600 py-2 px-4 rounded-lg hover:bg-pink-50 transition-colors"
                  >
                    Buy Now
                  </button>
                </div>

                {item.stock < 10 && item.stock > 0 && (
                  <p className="text-xs text-red-500 mt-2">
                    Only {item.stock} left in stock!
                  </p>
                )}
                {item.stock === 0 && (
                  <p className="text-xs text-gray-500 mt-2">Out of stock</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-6 bg-blue-50 rounded-lg">
          <div className="flex items-center">
            <Heart className="h-6 w-6 text-blue-600 mr-3" />
            <div>
              <h3 className="font-semibold text-blue-800">Wishlist Note</h3>
              <p className="text-sm text-blue-700 mt-1">
                Your wishlist is saved in your browser session. Items will remain here until you 
                remove them or close your browser. Sign in to save your wishlist permanently.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WishlistPage;