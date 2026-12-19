import React, { useState } from 'react';
import { MapPin, Upload, Settings, BarChart3 } from 'lucide-react';
import ZoneImport from '../../components/admin/ZoneImport';
import ZoneManagement from '../../components/admin/ZoneManagement';

const CoverageAdmin = () => {
  const [activeTab, setActiveTab] = useState('management');

  const tabs = [
    {
      id: 'management',
      label: 'Gestion des Zones',
      icon: MapPin,
      description: 'Visualiser et gérer les zones de couverture existantes'
    },
    {
      id: 'import',
      label: 'Import de Zones',
      icon: Upload,
      description: 'Importer des zones depuis Google Earth (.kmz/.kml), GeoJSON ou Excel'
    },
    {
      id: 'settings',
      label: 'Paramètres',
      icon: Settings,
      description: 'Configuration des paramètres de couverture'
    },
    {
      id: 'analytics',
      label: 'Analyses',
      icon: BarChart3,
      description: 'Statistiques et analyses de couverture'
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'management':
        return <ZoneManagement />;
      case 'import':
        return <ZoneImport />;
      case 'settings':
        return <CoverageSettings />;
      case 'analytics':
        return <CoverageAnalytics />;
      default:
        return <ZoneManagement />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* En-tête */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center">
              <MapPin className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Administration FTTH</h1>
                <p className="text-gray-600">Gestion des zones de couverture et import de données</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center transition-colors`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Description de l'onglet actif */}
        <div className="mb-6">
          <p className="text-gray-600">
            {tabs.find(tab => tab.id === activeTab)?.description}
          </p>
        </div>

        {/* Contenu de l'onglet */}
        {renderTabContent()}
      </div>
    </div>
  );
};

// Composant pour les paramètres (placeholder)
const CoverageSettings = () => {
  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center mb-6">
        <Settings className="h-6 w-6 text-blue-600 mr-2" />
        <h2 className="text-2xl font-bold text-gray-800">Paramètres de Couverture</h2>
      </div>
      
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rayon de recherche par défaut (mètres)
            </label>
            <input
              type="number"
              defaultValue="1000"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Seuil de qualité de signal minimum
            </label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
              <option value="1">1 étoile</option>
              <option value="2">2 étoiles</option>
              <option value="3">3 étoiles</option>
              <option value="4">4 étoiles</option>
              <option value="5">5 étoiles</option>
            </select>
          </div>
        </div>
        
        <div>
          <label className="flex items-center">
            <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
            <span className="ml-2 text-sm text-gray-700">
              Activer les notifications automatiques pour les nouvelles zones
            </span>
          </label>
        </div>
        
        <div>
          <label className="flex items-center">
            <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
            <span className="ml-2 text-sm text-gray-700">
              Afficher les zones en maintenance sur la carte
            </span>
          </label>
        </div>
        
        <div className="pt-4">
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Sauvegarder les paramètres
          </button>
        </div>
      </div>
    </div>
  );
};

// Composant pour les analyses (placeholder)
const CoverageAnalytics = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center mb-6">
          <BarChart3 className="h-6 w-6 text-blue-600 mr-2" />
          <h2 className="text-2xl font-bold text-gray-800">Analyses de Couverture</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">Demandes de Couverture</h3>
            <p className="text-3xl font-bold">1,247</p>
            <p className="text-blue-100 text-sm">Ce mois</p>
          </div>
          
          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">Taux de Satisfaction</h3>
            <p className="text-3xl font-bold">94.2%</p>
            <p className="text-green-100 text-sm">Zones couvertes</p>
          </div>
          
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">Temps de Réponse Moyen</h3>
            <p className="text-3xl font-bold">2.3s</p>
            <p className="text-purple-100 text-sm">API de vérification</p>
          </div>
        </div>
        
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Évolution de la Couverture</h3>
          <div className="bg-gray-50 rounded-lg p-8 text-center">
            <p className="text-gray-500">Graphique d'évolution de la couverture</p>
            <p className="text-sm text-gray-400 mt-2">
              (Intégration avec une bibliothèque de graphiques comme Chart.js ou Recharts)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CoverageAdmin;
