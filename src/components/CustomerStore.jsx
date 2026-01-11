import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { ageGroups, seasons, companies } from '../mockData';
import { ShoppingCart, Filter } from 'lucide-react';

const CustomerStore = () => {
  const { dresses, addSale } = useAppContext();
  const [selectedAgeGroup, setSelectedAgeGroup] = useState('All');
  const [selectedSeason, setSelectedSeason] = useState('All');
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [purchaseMessage, setPurchaseMessage] = useState('');

  const filteredDresses = dresses.filter(dress => {
    if (selectedAgeGroup !== 'All' && dress.ageGroup !== selectedAgeGroup) return false;
    if (selectedSeason !== 'All' && dress.season !== selectedSeason) return false;
    if (selectedCompany !== 'All' && dress.company !== selectedCompany) return false;
    return true;
  });

  const handleBuy = (dress) => {
    addSale({
      dressId: dress.id,
      dressName: dress.name,
      company: dress.company,
      ageGroup: dress.ageGroup,
      season: dress.season,
      price: dress.price
    });
    setPurchaseMessage(`Successfully purchased ${dress.name}!`);
    setTimeout(() => setPurchaseMessage(''), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white py-8 shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-4xl font-bold mb-2">Dress Marketplace</h1>
          <p className="text-pink-100">Find your perfect dress from top brands</p>
        </div>
      </div>

      {purchaseMessage && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg flex items-center">
            <ShoppingCart className="mr-2" />
            {purchaseMessage}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex items-center mb-4">
            <Filter className="mr-2 text-pink-500" />
            <h2 className="text-xl font-semibold">Filters</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Age Group</label>
              <select
                value={selectedAgeGroup}
                onChange={(e) => setSelectedAgeGroup(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                <option value="All">All Age Groups</option>
                {ageGroups.map(group => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Season</label>
              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                <option value="All">All Seasons</option>
                {seasons.map(season => (
                  <option key={season} value={season}>{season}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                <option value="All">All Brands</option>
                {companies.map(company => (
                  <option key={company} value={company}>{company}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-gray-600">Showing {filteredDresses.length} {filteredDresses.length === 1 ? 'dress' : 'dresses'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredDresses.map(dress => (
            <div key={dress.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="relative h-64 overflow-hidden bg-gray-200">
                <img
                  src={dress.image}
                  alt={dress.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded-full text-xs font-semibold text-pink-600">
                  {dress.season}
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-lg mb-1 text-gray-800">{dress.name}</h3>
                <p className="text-sm text-gray-500 mb-2">{dress.company}</p>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs bg-pink-100 text-pink-700 px-2 py-1 rounded-full">{dress.ageGroup}</span>
                  <span className="text-xl font-bold text-pink-600">Rs. {dress.price}</span>
                </div>
                <button
                  onClick={() => handleBuy(dress)}
                  className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white py-2 rounded-lg font-semibold hover:from-pink-600 hover:to-rose-600 transition-all duration-200 flex items-center justify-center"
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Buy Now
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredDresses.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No dresses found matching your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerStore;
