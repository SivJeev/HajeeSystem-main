import { useState, useEffect, useCallback, useRef } from 'react';
import api, { dressesApi } from '../services/api';
import {
  ShoppingCart, Filter, Heart, AlertCircle, Star, Truck,
  Shield, Tag, Users, Sparkles, Zap, TrendingUp, RefreshCw,
  Clock, Target, Users as UsersIcon, BarChart3, TrendingUp as TrendingUpIcon
} from 'lucide-react';
import AuthModal from './AuthModal';
import { useAppContext } from '../AppContext';
import dressImage01 from '../images/a (1).jpg';
import dressImage14 from '../images/a (14).jpg';
import dressImage15 from '../images/a (15).jpg';
import dressImage16 from '../images/a (16).jpg';
import dressImage17 from '../images/a (17).jpg';
import dressImage18 from '../images/a (18).jpg';
import dressImage19 from '../images/a (19).jpg';
import dressImage20 from '../images/a (20).jpg';
import dressImage21 from '../images/a (21).jpg';
import dressImage22 from '../images/a (22).jpg';
import dressImage23 from '../images/a (23).jpg';
import dressImage24 from '../images/a (24).jpg';
import dressImage25 from '../images/a (25).jpg';

const dressImages = [
  dressImage01,
  dressImage14,
  dressImage15,
  dressImage16,
  dressImage17,
  dressImage18,
  dressImage19,
  dressImage20,
  dressImage21,
  dressImage22,
  dressImage23,
  dressImage24,
  dressImage25
];

const commonDressNames = [
  'A-Line Midi Dress',
  'Wrap Maxi Dress',
  'Fit-and-Flare Dress',
  'Shirt Dress',
  'Bodycon Dress',
  'Skater Dress',
  'Slip Dress',
  'Peplum Dress',
  'Shift Dress',
  'T-shirt Dress',
  'Sweater Dress',
  'Pencil Dress',
  'Tiered Sundress'
];

const fallbackMatchReasons = [
  'Great value deal',
  'Fits your budget',
  'Popular pick',
  'Seasonal favorite',
  'Trending style',
  'Comfort-first choice'
];

const fallbackColors = [
  'Blue',
  'Green',
  'Black',
  'Pink',
  'Red',
  'White',
  'Yellow',
  'Orange',
  'Purple',
  'Teal',
  'Navy',
  'Beige'
];

const placeholderNameWords = [
  'lorem',
  'ipsum',
  'dolor',
  'amet',
  'consectetur',
  'adipiscing',
  'elit',
  'eiusmod',
  'tempor',
  'incididunt',
  'labore',
  'aliqua',
  'ullamco',
  'commodo',
  'duis',
  'aute',
  'irure',
  'reprehenderit',
  'voluptate',
  'cillum',
  'fugiat',
  'occaecat',
  'cupidatat',
  'proident',
  'deserunt',
  'mollit',
  'anim',
  'laborum',
  'quas'
];

const colorWords = [
  'black',
  'white',
  'red',
  'blue',
  'green',
  'yellow',
  'orange',
  'pink',
  'purple',
  'violet',
  'indigo',
  'brown',
  'beige',
  'cream',
  'grey',
  'gray',
  'gold',
  'silver',
  'navy',
  'teal',
  'maroon',
  'burgundy'
];

const isPlaceholderName = (name) => {
  if (!name) return true;
  const lower = name.toLowerCase();
  let matches = 0;
  for (const word of placeholderNameWords) {
    if (lower.includes(word)) {
      matches += 1;
    }
    if (matches >= 2) return true;
  }
  return false;
};

const getCommonName = (dress, index) => {
  const idNumber = Number(dress?.id);
  const nameIndex = Number.isFinite(idNumber)
    ? Math.abs(idNumber - 1) % commonDressNames.length
    : index % commonDressNames.length;
  return commonDressNames[nameIndex];
};

const removeColorFromName = (name) => {
  if (!name) return '';
  const colorPattern = new RegExp(`\\b(${colorWords.join('|')})\\b`, 'gi');
  return name
    .replace(colorPattern, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([:,-])/g, '$1')
    .trim();
};

const normalizeDressName = (name) =>
  removeColorFromName(name)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const getDressDisplayName = (dress, index) => getCommonName(dress, index);

const getDressRating = (dress, index) => {
  const explicit = Number(dress?.rating ?? dress?.rating_value ?? dress?.stars);
  if (Number.isFinite(explicit) && explicit > 0) {
    return Math.min(5, Math.max(1, Number(explicit.toFixed(1))));
  }
  const idNumber = Number(dress?.id);
  const seed = Number.isFinite(idNumber) ? Math.abs(idNumber) : index + 1;
  const rating = 3.6 + ((seed * 37) % 15) / 10;
  return Number(rating.toFixed(1));
};

const clampScore = (value) => {
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
};

const getDressMatchScore = (dress, index) => {
  const explicitScore = clampScore(
    Number(
      dress?.recommendation_score ??
        dress?.match_score ??
        dress?.ai_score ??
        dress?.score
    )
  );
  if (explicitScore !== null) return explicitScore;

  const popularityScore = clampScore(Number(dress?.popularity));
  if (popularityScore !== null) return popularityScore;

  const idNumber = Number(dress?.id);
  const seed = Number.isFinite(idNumber) ? Math.abs(idNumber) : index + 1;
  return 60 + (seed * 7) % 36;
};

const getDressMatchReason = (dress, index) => {
  const reason = typeof dress?.recommended_reason === 'string'
    ? dress.recommended_reason.trim()
    : '';
  if (reason) return reason;
  const idNumber = Number(dress?.id);
  const seed = Number.isFinite(idNumber) ? Math.abs(idNumber) : index + 1;
  return fallbackMatchReasons[seed % fallbackMatchReasons.length];
};

const getDressDisplayColor = (dress, index) => {
  const rawColor = typeof dress?.color === 'string' ? dress.color.trim() : '';
  if (rawColor) return rawColor;
  const idNumber = Number(dress?.id);
  const colorIndex = Number.isFinite(idNumber)
    ? Math.abs(idNumber - 1) % fallbackColors.length
    : index % fallbackColors.length;
  return fallbackColors[colorIndex];
};

const getLocalImageIndex = (dress, index) => {
  const override = Number(dress?.image_index);
  if (Number.isFinite(override)) {
    return Math.abs(override) % dressImages.length;
  }
  const idNumber = Number(dress?.id);
  return Number.isFinite(idNumber)
    ? Math.abs(idNumber - 1) % dressImages.length
    : index % dressImages.length;
};

const MIN_DISPLAY_COUNT = 6;

const createPlaceholderDress = (index, name, imageIndex) => ({
  id: `placeholder-${index + 1}`,
  name,
  price: 2499 + (index % 4) * 300,
  category: 'Featured',
  company: 'Store Collection',
  size: 'M',
  color: fallbackColors[index % fallbackColors.length],
  stock_quantity: 12,
  is_available: true,
  is_placeholder: true,
  image_index: imageIndex
});

const ensureMinDisplayDresses = (list) => {
  if (!Array.isArray(list) || list.length === 0 || list.length >= MIN_DISPLAY_COUNT) {
    return Array.isArray(list) ? list : [];
  }
  const padded = [...list];
  const needed = MIN_DISPLAY_COUNT - padded.length;
  const startIndex = padded.length;

  const usedNames = new Set(
    padded
      .map((dress, index) => getDressDisplayName(dress, index))
      .filter(Boolean)
      .map((name) => normalizeDressName(name))
  );

  const usedImageIndexes = new Set(
    padded.map((dress, index) => getLocalImageIndex(dress, index))
  );

  const availableNames = commonDressNames.filter(
    (name) => !usedNames.has(normalizeDressName(name))
  );
  let nameCursor = 0;
  let fallbackCounter = 1;

  for (let i = 0; i < needed; i += 1) {
    const name = availableNames[nameCursor] || `Collection Item ${fallbackCounter}`;
    if (availableNames[nameCursor]) {
      nameCursor += 1;
    } else {
      fallbackCounter += 1;
    }

    let imageIndex = null;
    for (let j = 0; j < dressImages.length; j += 1) {
      if (!usedImageIndexes.has(j)) {
        imageIndex = j;
        break;
      }
    }

    if (imageIndex === null) {
      imageIndex = (startIndex + i) % dressImages.length;
    }

    usedNames.add(normalizeDressName(name));
    usedImageIndexes.add(imageIndex);
    padded.push(createPlaceholderDress(startIndex + i, name, imageIndex));
  }
  return padded;
};

const isAbsoluteUrl = (value) =>
  /^https?:\/\//i.test(value) || value.startsWith('data:');

const getApiImageBase = () => {
  const baseUrl = api?.defaults?.baseURL || '';
  if (!baseUrl) return '';
  return baseUrl.replace(/\/api\/?$/i, '');
};

const apiImageBase = getApiImageBase();

const getFallbackImage = (dress, index) => {
  const imageIndex = getLocalImageIndex(dress, index);
  return dressImages[imageIndex];
};

const resolveApiImage = (value) => {
  if (!value) return null;
  if (isAbsoluteUrl(value)) return value;
  if (!apiImageBase) return null;
  return `${apiImageBase.replace(/\/$/, '')}/${value.replace(/^\//, '')}`;
};

const getDressImage = (dress, index) => {
  const fallback = getFallbackImage(dress, index);
  const apiImage = dress?.image_url || dress?.image;
  const resolvedApiImage = resolveApiImage(apiImage);
  return {
    src: resolvedApiImage || fallback,
    fallback
  };
};

const CustomerStore = () => {
  const { currentUser, addToCart, addToWishlist, isInWishlist, userProfile } = useAppContext();

  const [dresses, setDresses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [selectedVendor, setSelectedVendor] = useState('All');
  const [priceRange, setPriceRange] = useState([1500, 50000]);
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(false);
  const [segmentLoading, setSegmentLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('all');
  const [segmentEnabled, setSegmentEnabled] = useState(false);
  const [segmentInsights, setSegmentInsights] = useState(null);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [segmentDresses, setSegmentDresses] = useState([]);
  const [segmentStatus, setSegmentStatus] = useState('idle');
  const [segmentLastUpdated, setSegmentLastUpdated] = useState(null);

  const hasLoadedDresses = useRef(false);
  const hasLoadedSegment = useRef(false);
  const lastCustomerId = useRef(null);

  const calculateAge = (dob) => {
    if (!dob) return null;
    const birthDate = typeof dob === 'string' ? new Date(dob) : dob;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const loadAllDresses = useCallback(async () => {
    if (hasLoadedDresses.current) return;

    setLoading(true);
    hasLoadedDresses.current = true;

    try {
      const response = await dressesApi.getAllDresses();

      if (response?.data?.success) {
        const dressData = response.data.dresses || [];
        setDresses(dressData);

        const uniqueCategories = ['All', ...new Set(dressData.map(d => d.category).filter(Boolean))];
        setCategories(uniqueCategories);

        const uniqueCompanies = ['All', ...new Set(dressData.map(d => d.company).filter(Boolean))];
        setCompanies(uniqueCompanies);

        const uniqueVendors = ['All', ...new Set(dressData.map(d => d.vendor || d.vendor_name).filter(Boolean))];
        setVendors(uniqueVendors);
      }
    } catch (error) {
      console.error('Error loading dresses:', error);
      showMessage('Failed to load dresses', 'error');
      hasLoadedDresses.current = false;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSegmentRecommendations = useCallback(async (profile) => {
    if (!profile) {
      return;
    }

    if (hasLoadedSegment.current && lastCustomerId.current === profile.customer_id) {
      return;
    }

    setSegmentLoading(true);
    setSegmentStatus('loading');
    hasLoadedSegment.current = true;
    lastCustomerId.current = profile.customer_id;

    try {

      const response = await dressesApi.getSegmentRecommendations({
        customer_id: profile.customer_id,
        age: profile.age,
        gender: profile.gender,
        budget: profile.budget,
        limit: 100
      });

      if (response?.data?.success) {
        const segmentDressesData = response.data.dresses || [];
        const insights = response.data.segment_insights || {};

        setSegmentDresses(segmentDressesData);
        setSegmentInsights(insights);

        setDresses(prevDresses => {
          const segmentMap = new Map(
            segmentDressesData.map(d => [d.id, {
              ...d,
              is_segment_recommended: true,
              is_recommended: true
            }])
          );

          const mergedDresses = prevDresses.map(dress => {
            const segmentData = segmentMap.get(dress.id);
            if (segmentData) {
              segmentMap.delete(dress.id);
              return { ...dress, ...segmentData };
            }
            return dress;
          });

          segmentMap.forEach(newDress => {
            mergedDresses.push(newDress);
          });

          return mergedDresses;
        });

        showMessage(`✨ ${segmentDressesData.length} personalized recommendations loaded!`, 'success');
      } else {
        showMessage('Using general recommendations', 'info');
      }
    } catch (error) {
      console.error('Error loading segment recommendations:', error);
      showMessage('Could not load personalized recommendations', 'error');
      hasLoadedSegment.current = false;
      setViewMode('all');
    } finally {
      setSegmentLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllDresses();
  }, [loadAllDresses]);

  useEffect(() => {
    if (currentUser) {

      const calculatedAge = currentUser.dob
        ? calculateAge(currentUser.dob)
        : (userProfile?.age || currentUser?.age || 25);

      const profile = {
        customer_id: currentUser.id,
        age: calculatedAge,
        gender: currentUser.gender || userProfile?.gender || 'Female',
        budget: userProfile?.budget || currentUser?.budget || 10000,
        isNewCustomer: currentUser.isNewCustomer !== undefined
          ? currentUser.isNewCustomer
          : (userProfile?.isNewCustomer || true)
      };

      setCustomerProfile(profile);
      setSegmentEnabled(true);

      loadSegmentRecommendations(profile);
    } else {
      setSegmentEnabled(false);
      setCustomerProfile(null);
      setViewMode('all');
      hasLoadedSegment.current = false;
      lastCustomerId.current = null;
    }
  }, [currentUser?.id, loadSegmentRecommendations]);

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 4000);
  };

  const handleAddToCart = (dress, displayName) => {
    if (!currentUser || currentUser.role !== 'customer') {
      setAuthModalMessage('Please login or register as a customer to add items to your cart');
      setShowAuthModal(true);
      return;
    }
    addToCart(dress);
    showMessage(`${displayName || dress.name} added to cart!`, 'success');
  };

  const handleAddToWishlist = (dress, displayName) => {
    if (!currentUser || currentUser.role !== 'customer') {
      setAuthModalMessage('Please login or register as a customer to add items to your wishlist');
      setShowAuthModal(true);
      return;
    }
    if (isInWishlist(dress.id)) {
      showMessage(`${displayName || dress.name} is already in your wishlist`, 'info');
    } else {
      addToWishlist(dress);
      showMessage(`${displayName || dress.name} added to wishlist!`, 'success');
    }
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedCompany('All');
    setSelectedVendor('All');
    setPriceRange([1500, 50000]);
    setSortBy('featured');
    setViewMode('all');
  };

  const refreshSegmentRecommendations = () => {
    if (segmentEnabled && customerProfile) {
      console.log('🔄 Manually refreshing segment recommendations');
      hasLoadedSegment.current = false;
      loadSegmentRecommendations(customerProfile);
    }
  };

  const filteredDresses = dresses
    .filter(dress => {
      if (selectedCategory !== 'All' && dress.category !== selectedCategory) return false;
      if (selectedCompany !== 'All' && dress.company !== selectedCompany) return false;
      if (selectedVendor !== 'All' && (dress.vendor || dress.vendor_name) !== selectedVendor) return false;
      if (dress.price < priceRange[0] || dress.price > priceRange[1]) return false;
      if (dress.price < 1500) return false;

      if (viewMode === 'segment' && !dress.is_segment_recommended) return false;
      if (viewMode === 'popular' && !dress.popularity) return false;
      if (viewMode === 'new') {
        const createdDate = new Date(dress.created_at);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        if (createdDate < thirtyDaysAgo) return false;
      }

      return dress.is_available !== false && dress.stock_quantity > 0;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'newest':
          return new Date(b.created_at) - new Date(a.created_at);
        case 'popular':
          return (b.popularity || 0) - (a.popularity || 0);
        case 'recommended':
          return (b.recommendation_score || 0) - (a.recommendation_score || 0);
        default:
          if (viewMode === 'segment') {
            return (b.recommendation_score || 0) - (a.recommendation_score || 0);
          }
          return 0;
      }
    });

  const displayDresses = filteredDresses;
  const renderDresses = viewMode === 'all'
    ? ensureMinDisplayDresses(displayDresses)
    : displayDresses;
  const segmentMatchCount = dresses.filter(d => d.is_segment_recommended).length;
  const similarCustomersCount = segmentInsights?.similar_customers_found || 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        message={authModalMessage}
      />

      {message.text && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-slide-down">
          <div className={`${message.type === 'success' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
              message.type === 'error' ? 'bg-gradient-to-r from-red-500 to-rose-600' :
                'bg-gradient-to-r from-blue-500 to-cyan-600'
            } text-white px-6 py-3 rounded-xl shadow-2xl backdrop-blur-sm border border-white/20`}>
            <div className="flex items-center">
              {message.type === 'success' ? <ShoppingCart className="mr-2" /> :
                message.type === 'error' ? <AlertCircle className="mr-2" /> :
                  <Sparkles className="mr-2" />}
              {message.text}
            </div>
          </div>
        </div>
      )}

      <div className="relative bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 text-white py-12 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="text-center md:text-left mb-6 md:mb-0">
              <div className="flex items-center justify-center md:justify-start mb-3">
                <Sparkles className="h-8 w-8 mr-2 animate-pulse" />
                <h1 className="text-4xl md:text-5xl font-bold">
                  {segmentEnabled ? '✨ Personalized Store' : 'Fashion Store'}
                </h1>
              </div>
              <p className="text-lg text-pink-100">
                {segmentEnabled
                  ? `Hi ${currentUser?.name || 'there'}! Dresses recommended based on ${similarCustomersCount} customers like you`
                  : 'Discover amazing dresses tailored for you'
                }
              </p>
            </div>
            {segmentEnabled && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                <div className="flex items-center mb-3">
                  <UsersIcon className="h-5 w-5 text-pink-200 mr-2" />
                  <span className="font-bold">AI Recommendations Active</span>
                </div>
                <div className="text-sm text-pink-100 mb-3">
                  {segmentInsights?.recommendation_engine === 'customer_segmentation' ? (
                    <span>🎯 Using customer segmentation AI</span>
                  ) : segmentInsights?.fallback_used ? (
                    <span>📊 Using demographic-based matching</span>
                  ) : (
                    <span>🤖 Smart recommendations enabled</span>
                  )}
                </div>
                <button
                  onClick={refreshSegmentRecommendations}
                  className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center"
                  disabled={segmentLoading}
                >
                  <RefreshCw className={`h-3 w-3 mr-1 ${segmentLoading ? 'animate-spin' : ''}`} />
                  {segmentLoading ? 'Refreshing...' : 'Refresh Recommendations'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {segmentInsights && viewMode === 'segment' && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-y border-blue-200">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center">
                <BarChart3 className="h-5 w-5 text-blue-600 mr-2" />
                <div>
                  <span className="font-bold text-blue-700">Segment Insights</span>
                  <span className="ml-2 text-sm text-blue-600">
                    • Based on {similarCustomersCount} similar customers
                  </span>
                  {segmentInsights.rf_model_used && (
                    <span className="ml-2 text-xs text-blue-500">
                      • Enhanced with ML model
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-4 flex-wrap">
                {segmentInsights.top_categories?.slice(0, 3).map((cat, idx) => (
                  <div key={idx} className="flex items-center text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                    <TrendingUpIcon className="h-4 w-4 mr-1" />
                    <span>{cat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white shadow border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-gray-200">
            <div className="text-center py-4">
              <div className="text-2xl font-bold text-pink-600">{dresses.length}</div>
              <div className="text-sm text-gray-500">Total Dresses</div>
            </div>
            <div className="text-center py-4">
              <div className="text-2xl font-bold text-purple-600">{companies.length - 1}</div>
              <div className="text-sm text-gray-500">Brands</div>
            </div>
            <div className="text-center py-4">
              <div className="text-2xl font-bold text-rose-600">{vendors.length - 1}</div>
              <div className="text-sm text-gray-500">Vendors</div>
            </div>
            <div className="text-center py-4">
              <div className="text-2xl font-bold text-blue-600">
                {segmentEnabled ? similarCustomersCount : '--'}
              </div>
              <div className="text-sm text-gray-500">Similar Customers</div>
            </div>
            <div className="text-center py-4">
              <div className="text-2xl font-bold text-green-600">
                {segmentMatchCount}
              </div>
              <div className="text-sm text-gray-500">AI Matches</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className={`lg:w-1/4 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white rounded-xl shadow-lg border p-6 sticky top-24">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800 flex items-center">
                  <Filter className="mr-2 text-pink-500" />
                  Filters
                </h2>
                <button
                  onClick={resetFilters}
                  className="text-sm text-pink-600 hover:text-pink-700 font-medium"
                >
                  Reset All
                </button>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">View Mode</h3>
                <div className="space-y-2">
                  <button
                    onClick={() => setViewMode('all')}
                    className={`w-full text-left px-4 py-2 rounded-lg transition-all ${viewMode === 'all'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white'
                        : 'text-gray-600 hover:bg-pink-50'
                      }`}
                  >
                    All Dresses
                  </button>
                  {segmentEnabled && (
                    <button
                      onClick={() => setViewMode('segment')}
                      className={`w-full text-left px-4 py-2 rounded-lg transition-all flex items-center ${viewMode === 'segment'
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white'
                          : 'text-gray-600 hover:bg-blue-50'
                        }`}
                    >
                      <UsersIcon className="h-4 w-4 mr-2" />
                      AI Recommended ({segmentMatchCount})
                    </button>
                  )}
                  <button
                    onClick={() => setViewMode('popular')}
                    className={`w-full text-left px-4 py-2 rounded-lg transition-all ${viewMode === 'popular'
                        ? 'bg-gradient-to-r from-purple-500 to-violet-500 text-white'
                        : 'text-gray-600 hover:bg-purple-50'
                      }`}
                  >
                    Most Popular
                  </button>
                  <button
                    onClick={() => setViewMode('new')}
                    className={`w-full text-left px-4 py-2 rounded-lg transition-all ${viewMode === 'new'
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                        : 'text-gray-600 hover:bg-green-50'
                      }`}
                  >
                    New Arrivals
                  </button>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Sort By</h3>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-pink-500 focus:border-pink-500"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="popular">Most Popular</option>
                  {segmentEnabled && <option value="recommended">AI Score (Best Match)</option>}
                </select>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Price Range</h3>
                <div className="space-y-4">
                  <input
                    type="range"
                    min="1500"
                    max="50000"
                    step="1000"
                    value={priceRange[0]}
                    onChange={(e) => setPriceRange([parseInt(e.target.value), priceRange[1]])}
                    className="w-full h-2 bg-gradient-to-r from-gray-200 to-pink-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <input
                    type="range"
                    min="0"
                    max="50000"
                    step="1000"
                    value={priceRange[1]}
                    onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                    className="w-full h-2 bg-gradient-to-r from-pink-200 to-rose-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Rs. {priceRange[0].toLocaleString()}</span>
                    <span>Rs. {priceRange[1].toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Category</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {categories.map(category => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`block w-full text-left px-3 py-2 rounded ${selectedCategory === category
                          ? 'bg-pink-100 text-pink-700 font-medium'
                          : 'text-gray-600 hover:bg-gray-100'
                        }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              {segmentEnabled && customerProfile && (
                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="text-sm font-semibold text-blue-700 mb-2 flex items-center">
                    <UsersIcon className="h-4 w-4 mr-1" />
                    Your Profile
                  </h4>
                  <div className="space-y-1 text-sm text-blue-600">
                    <div className="flex justify-between">
                      <span>Age:</span>
                      <span className="font-medium">{customerProfile.age} years</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gender:</span>
                      <span className="font-medium">{customerProfile.gender}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Budget:</span>
                      <span className="font-medium">Rs. {customerProfile.budget?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Type:</span>
                      <span className="font-medium">
                        {customerProfile.isNewCustomer ? '🆕 New' : '🔄 Returning'}
                      </span>
                    </div>
                  </div>
                  {segmentInsights?.fallback_used && (
                    <div className="mt-2 text-xs text-blue-500 italic">
                      Using demographic matching
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:w-3/4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden mb-4 w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white py-3 rounded-lg font-semibold flex items-center justify-center"
            >
              <Filter className="mr-2" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>

            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">
                    {viewMode === 'segment' ? '🎯 AI Recommendations' :
                      viewMode === 'popular' ? '🔥 Most Popular' :
                        viewMode === 'new' ? '✨ New Arrivals' : '👗 All Dresses'}
                  </h2>
                  <p className="text-gray-600 mt-1">
                    {displayDresses.length} {displayDresses.length === 1 ? 'dress' : 'dresses'} found
                    {viewMode === 'segment' && similarCustomersCount > 0 && (
                      <span> • Based on {similarCustomersCount} similar customers</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center space-x-2 mt-4 md:mt-0">
                  {selectedCategory !== 'All' && (
                    <span className="bg-pink-100 text-pink-700 px-3 py-1 rounded-full text-sm">
                      {selectedCategory}
                    </span>
                  )}
                  {viewMode === 'segment' && (
                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm flex items-center">
                      <UsersIcon className="h-3 w-3 mr-1" />
                      AI Match
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!currentUser && viewMode === 'segment' && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 mb-6">
                <div className="flex items-center">
                  <UsersIcon className="h-8 w-8 text-blue-500 mr-4" />
                  <div className="flex-1">
                    <h3 className="font-bold text-blue-700">🔒 Login for AI Recommendations</h3>
                    <p className="text-blue-600 mt-1">Sign in to get personalized dress recommendations based on customers similar to you.</p>
                  </div>
                  <button
                    onClick={() => {
                      setAuthModalMessage('Login to unlock AI-powered personalized recommendations based on customer segmentation');
                      setShowAuthModal(true);
                    }}
                    className="ml-4 bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-2 rounded-lg font-semibold hover:opacity-90 transition-opacity"
                  >
                    Login Now
                  </button>
                </div>
              </div>
            )}

            {(loading || segmentLoading) && (
              <div className="flex flex-col justify-center items-center py-20">
                <div className="relative mb-4">
                  <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-pink-500"></div>
                  <div className="animate-ping absolute inset-0 rounded-full border-2 border-pink-300 opacity-75"></div>
                </div>
                <p className="text-gray-600 font-medium">
                  {segmentLoading ? '🤖 Loading AI recommendations...' : '📦 Loading dresses...'}
                </p>
              </div>
            )}

            {!loading && !segmentLoading && (
              <>
                {displayDresses.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {renderDresses.map((dress, index) => {
                      const { src, fallback } = getDressImage(dress, index);
                      const displayName = getDressDisplayName(dress, index);
                      const matchScore = getDressMatchScore(dress, index);
                      const matchReason = getDressMatchReason(dress, index);
                      const ratingValue = getDressRating(dress, index);
                      const wishlistActive = isInWishlist(dress.id);
                      const wishlistClassName = wishlistActive
                        ? 'bg-gradient-to-r from-red-500 to-pink-600 text-white scale-110'
                        : 'bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-white hover:scale-110';

                      return (
                        <div key={dress.id} className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all hover:-translate-y-1 duration-200">
                        
                          <div className="relative h-64 overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200">
                            <img
                              src={src}
                              alt={displayName}
                              onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src = fallback;
                              }}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />

                          {dress.is_segment_recommended && (
                            <div className="absolute top-3 left-3 z-10">
                              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center shadow-lg animate-pulse">
                                <Sparkles className="h-3 w-3 mr-1" />
                                AI Pick
                              </div>
                            </div>
                          )}

                          <div className="absolute top-3 right-3 z-10">
                            <div className="bg-black/70 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-medium">
                              {dress.category}
                            </div>
                          </div>

                          {dress.segment_customers > 0 && (
                            <div className="absolute bottom-3 left-3 z-10">
                              <div className="bg-white/95 backdrop-blur-sm text-gray-700 px-2 py-1 rounded-lg text-xs font-medium shadow">
                                👥 {dress.segment_customers} bought this
                              </div>
                            </div>
                          )}

                          {dress.match_quality && (
                            <div className="absolute bottom-3 right-14 z-10">
                              <div className={`px-2 py-1 rounded-lg text-xs font-bold shadow ${dress.match_quality === 'excellent' ? 'bg-green-500 text-white' :
                                  dress.match_quality === 'good' ? 'bg-blue-500 text-white' :
                                    'bg-gray-500 text-white'
                                }`}>
                                {dress.match_quality === 'excellent' ? '⭐ Excellent' :
                                  dress.match_quality === 'good' ? '✓ Good' : 'Fair'}
                              </div>
                            </div>
                          )}

                          <button
                            onClick={() => handleAddToWishlist(dress, displayName)}
                            className={`absolute bottom-3 right-3 z-10 p-2 rounded-full shadow-lg transition-all ${wishlistClassName}`}
                          >
                            <Heart className="h-5 w-5" fill={wishlistActive ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        <div className="p-6">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <h3 className="font-bold text-lg text-gray-800 line-clamp-1 group-hover:text-pink-600 transition-colors">
                                {displayName}
                              </h3>
                              <p className="text-sm text-gray-500 line-clamp-1">{dress.company}</p>
                            </div>
                            <div className="flex items-center">
                              <Star className="h-4 w-4 text-yellow-400 fill-current" />
                              <span className="text-sm font-medium ml-1">{ratingValue}</span>
                            </div>
                          </div>

                          <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                            <p className="text-sm text-blue-800 font-medium mb-2">
                              {matchReason}
                            </p>
                            <div className="mt-2">
                              <div className="flex justify-between text-xs text-blue-600 mb-1">
                                <span className="font-semibold">AI Match Score</span>
                                <span className="font-bold">{matchScore}%</span>
                              </div>
                              <div className="w-full bg-blue-200 rounded-full h-2 overflow-hidden">
                                <div
                                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-500"
                                  style={{ width: `${matchScore}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-2 mb-4 text-sm text-gray-600">
                            <div className="flex items-center">
                              <Tag className="h-3 w-3 mr-1 text-gray-400" />
                              <span>Size: <strong>{dress.size}</strong></span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t pt-4">
                            <div>
                              <div className="text-2xl font-bold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">
                                Rs. {parseFloat(dress.price).toLocaleString()}
                              </div>
                              <div className={`text-xs mt-1 flex items-center ${dress.stock_quantity > 10 ? 'text-green-600' :
                                  dress.stock_quantity > 0 ? 'text-orange-600' : 'text-red-600'
                                }`}>
                                {dress.stock_quantity > 10 ? (
                                  <>In Stock ({dress.stock_quantity})</>
                                ) : dress.stock_quantity > 0 ? (
                                  <>
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    Only {dress.stock_quantity} left!
                                  </>
                                ) : (
                                  <>Out of Stock</>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => handleAddToCart(dress, displayName)}
                              disabled={dress.stock_quantity === 0}
                              className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-5 py-2.5 rounded-lg font-semibold hover:from-pink-600 hover:to-rose-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg disabled:hover:shadow-md flex items-center"
                            >
                              <ShoppingCart className="h-4 w-4 mr-1" />
                              Add
                            </button>
                          </div>
                        </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <div className="max-w-md mx-auto">
                      <div className="h-24 w-24 mx-auto mb-6 bg-gradient-to-r from-pink-100 to-rose-100 rounded-full flex items-center justify-center">
                        {viewMode === 'segment' ? (
                          <UsersIcon className="h-12 w-12 text-pink-500" />
                        ) : (
                          <AlertCircle className="h-12 w-12 text-gray-400" />
                        )}
                      </div>
                      <h3 className="text-2xl font-bold text-gray-800 mb-3">
                        {viewMode === 'segment' ? 'No AI recommendations yet' : 'No dresses found'}
                      </h3>
                      <p className="text-gray-600 mb-6">
                        {viewMode === 'segment'
                          ? 'We couldn\'t find personalized recommendations. Try browsing all dresses or adjust your profile.'
                          : 'Try adjusting your filters or search criteria'
                        }
                      </p>
                      <div className="flex gap-4 justify-center">
                        <button
                          onClick={resetFilters}
                          className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity"
                        >
                          Reset Filters
                        </button>
                        {viewMode === 'segment' && (
                          <button
                            onClick={() => setViewMode('all')}
                            className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity"
                          >
                            Browse All Dresses
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      
      <div className="bg-gradient-to-r from-gray-900 to-black text-white py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="bg-gradient-to-r from-pink-500 to-rose-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Truck className="h-8 w-8" />
              </div>
              <h4 className="text-xl font-bold mb-2">Free Shipping</h4>
              <p className="text-gray-300 text-sm">On orders above Rs. 5,000</p>
            </div>
            <div className="text-center">
              <div className="bg-gradient-to-r from-purple-500 to-violet-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Shield className="h-8 w-8" />
              </div>
              <h4 className="text-xl font-bold mb-2">Secure Payment</h4>
              <p className="text-gray-300 text-sm">100% secure payments</p>
            </div>
            <div className="text-center">
              <div className="bg-gradient-to-r from-blue-500 to-cyan-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-8 w-8" />
              </div>
              <h4 className="text-xl font-bold mb-2">AI Powered</h4>
              <p className="text-gray-300 text-sm">Smart recommendations</p>
            </div>
            <div className="text-center">
              <div className="bg-gradient-to-r from-green-500 to-emerald-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8" />
              </div>
              <h4 className="text-xl font-bold mb-2">Trusted</h4>
              <p className="text-gray-300 text-sm">By thousands of customers</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerStore;
