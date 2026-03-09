import { Heart, ShoppingCart } from 'lucide-react';
import { useAppContext } from '../AppContext';

const ProductCard = ({ product }) => {
  const { 
    addToCart, 
    addToWishlist, 
    removeFromWishlist, 
    isInWishlist 
  } = useAppContext();

  const inWishlist = isInWishlist(product.id);

  return (
    <div className="product-card">
      
      <div className="flex space-x-2 mt-4">
        <button
          onClick={() => addToCart(product)}
          className="flex-1 bg-pink-600 text-white py-2 px-4 rounded-lg hover:bg-pink-700"
        >
          <ShoppingCart className="h-4 w-4 inline mr-2" />
          Add to Cart
        </button>
        
        <button
          onClick={() => inWishlist ? removeFromWishlist(product.id) : addToWishlist(product)}
          className={`p-2 rounded-lg ${
            inWishlist 
              ? 'bg-red-100 text-red-600 hover:bg-red-200' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <Heart className={`h-5 w-5 ${inWishlist ? 'fill-current' : ''}`} />
        </button>
      </div>
    </div>
  );
};