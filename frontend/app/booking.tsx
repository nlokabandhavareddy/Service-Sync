import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
  Image,
  Dimensions
} from "react-native";
import { apiCall } from "../services/api";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import Animated, { FadeInRight, FadeInDown } from "react-native-reanimated";
import Header from "../components/Header";
import Footer from "../components/Footer";

const { width } = Dimensions.get('window');
const isLarge = width > 768;

// We will fetch these from the backend instead of hardcoding
// const CATEGORIES = [
//   { id: "All", icon: "grid-outline" },
//   { id: "General", icon: "construct-outline" },
//   { id: "Detailing", icon: "sparkles-outline" },
//   { id: "Tyres", icon: "car-outline" },
//   { id: "Wash", icon: "water-outline" },
// ];

export const MOCK_PROVIDERS = [
  { id: 1, name: "AutoCare Hub", rating: 4.8, reviews: 124, distance: "2.5 km", price: "$45", image: "https://images.unsplash.com/photo-1595246140597-2ac87515ee04?auto=format&fit=crop&w=300&q=80", type: "General" },
  { id: 2, name: "QuickFix Mechanics", rating: 4.5, reviews: 89, distance: "3.8 km", price: "$40", image: "https://images.unsplash.com/photo-1625047509248-ec889cbff17f?auto=format&fit=crop&w=300&q=80", type: "General" },
  { id: 3, name: "Elite Motors", rating: 4.9, reviews: 210, distance: "5.1 km", price: "$60", image: "https://images.unsplash.com/photo-1632823462993-9c882436f982?auto=format&fit=crop&w=300&q=80", type: "General" },
  { id: 4, name: "Wheel Works Express", rating: 4.7, reviews: 156, distance: "1.2 km", price: "$49", image: "https://images.unsplash.com/photo-1579739701048-522197171e21?auto=format&fit=crop&w=300&q=80", type: "Tyres" },
  { id: 5, name: "Sparkle Wash Station", rating: 4.6, reviews: 342, distance: "1.5 km", price: "$25", image: "https://images.unsplash.com/photo-1520340356584-f9917d1e5114?auto=format&fit=crop&w=300&q=80", type: "Wash" },
  { id: 6, name: "Tire Pros Auto Center", rating: 4.8, reviews: 420, distance: "2.8 km", price: "$89", image: "https://images.unsplash.com/photo-1580274455191-1c62238fa333?auto=format&fit=crop&w=300&q=80", type: "Tyres" },
  { id: 7, name: "Grip Master Tyres", rating: 4.4, reviews: 92, distance: "5.2 km", price: "$65", image: "https://images.unsplash.com/photo-1599839619722-39751411ea63?auto=format&fit=crop&w=300&q=80", type: "Tyres" },
  { id: 8, name: "Rubber Track Tires", rating: 4.9, reviews: 812, distance: "6.1 km", price: "$110", image: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=300&q=80", type: "Tyres" },
  { id: 9, name: "Crystal Clean Wash", rating: 4.7, reviews: 201, distance: "3.1 km", price: "$30", image: "https://images.unsplash.com/photo-1601362840469-51e4d8d58785?auto=format&fit=crop&w=300&q=80", type: "Detailing" },
  { id: 10, name: "Premium Detail Wash", rating: 4.9, reviews: 520, distance: "4.5 km", price: "$55", image: "https://images.unsplash.com/photo-1605658607386-8bcaf4c4310d?auto=format&fit=crop&w=300&q=80", type: "Detailing" },
  { id: 11, name: "Eco Splash Auto Wash", rating: 4.3, reviews: 112, distance: "2.0 km", price: "$20", image: "https://images.unsplash.com/photo-1552528751-246df16e25ec?auto=format&fit=crop&w=300&q=80", type: "Wash" }
];

export default function BookingScreen() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [categories, setCategories] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>(MOCK_PROVIDERS);
  const params = useLocalSearchParams();
  const searchCategory = params.category as string | undefined;
  const activeCategory = selectedCategory ?? (searchCategory || "All");

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [vehiclesRes, providersRes, categoriesRes] = await Promise.allSettled([
        apiCall("/vehicles/", "GET"),
        apiCall("/service-centers/", "GET"),
        apiCall("/categories/", "GET"),
      ]);
      if (!mounted) return;
      if (vehiclesRes.status === "fulfilled" && Array.isArray(vehiclesRes.value)) {
        setVehicles(vehiclesRes.value);
        if (vehiclesRes.value.length > 0) {
          setVehicleId(String(vehiclesRes.value[0].id));
        }
      } else if (vehiclesRes.status === "rejected") {
        console.warn("Could not fetch vehicles:", vehiclesRes.reason?.message);
      }

      if (
        providersRes.status === "fulfilled" &&
        Array.isArray(providersRes.value) &&
        providersRes.value.length > 0
      ) {
        setProviders(providersRes.value);
      } else if (providersRes.status === "rejected") {
        console.warn("Could not fetch service centers:", providersRes.reason?.message);
      }

      if (
        categoriesRes.status === "fulfilled" &&
        Array.isArray(categoriesRes.value) &&
        categoriesRes.value.length > 0
      ) {
        setCategories([
          { id: -1, name: "All", icon_name: "grid-outline" },
          ...categoriesRes.value,
        ]);
      } else {
        if (categoriesRes.status === "rejected") {
          console.warn("Could not fetch categories:", categoriesRes.reason?.message);
        }
        setCategories([{ id: -1, name: "All", icon_name: "grid-outline" }]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleBookProvider = (provider: any) => {
    if (!vehicleId && vehicles.length === 0) {
      if (Platform.OS === 'web') {
        window.alert("Please ensure you have a registered vehicle first.");
      } else {
        Alert.alert("Error", "Please ensure you have a registered vehicle first.");
      }
      return;
    }
    
    const activeVehicleId = vehicleId || vehicles[0].id.toString();
    const activeVehicle = vehicles.find(v => v.id.toString() === activeVehicleId);
    
    router.push({
      pathname: "/mechanicDetails",
      params: {
        vehicleId: activeVehicleId,
        providerId: provider.id.toString(),
        vehicleMake: activeVehicle ? activeVehicle.make : "Toyota"
      }
    });
  };

  const getProviderType = (provider: any) =>
    String(
      provider?.type ||
        (Array.isArray(provider?.services) && provider.services[0]) ||
        "General"
    );

  const getMinPriceInr = (provider: any) => {
    const raw = String(provider?.price ?? "$45").replace(/[^0-9.]/g, "");
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? Math.round(parsed * 80) : 3600;
  };

  const filteredProviders = providers.filter((p) => {
    const providerType = getProviderType(p);
    const providerName = String(p?.name || "");
    return (
      (activeCategory === "All" ||
        providerType === activeCategory ||
        providerType.includes("Car")) &&
      providerName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Header />
      
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* Categories/Search Top Bar */}
        <View style={styles.searchTopBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {categories.map((cat, idx) => (
              <Animated.View key={cat.id} entering={FadeInRight.delay(idx * 100).duration(500)}>
                <TouchableOpacity 
                  style={[styles.categoryChip, activeCategory === cat.name && styles.categoryChipActive]}
                  onPress={() => setSelectedCategory(cat.name)}
                >
                  <Text style={[styles.categoryText, activeCategory === cat.name && styles.categoryTextActive]}>{cat.name}</Text>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </ScrollView>
          <View style={styles.searchBox}>
             <TextInput
                style={styles.searchInput}
                placeholder="Search services..."
                placeholderTextColor={theme.colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              <TouchableOpacity style={styles.searchIconBtn}>
                <Ionicons name="search" size={20} color="#fff" />
              </TouchableOpacity>
          </View>
        </View>

        {/* Results Grid */}
        <View style={[styles.resultsSection, isLarge && styles.resultsSectionWeb]}>
          <View style={styles.gridContainer}>
            {filteredProviders.map((provider, index) => (
              <Animated.View key={provider.id} entering={FadeInDown.delay(index * 150).duration(600)} style={isLarge ? styles.cardWrapperWeb : styles.cardWrapper}>
                <TouchableOpacity style={styles.providerCard} onPress={() => handleBookProvider(provider)}>
                  
                  <View style={styles.cardLayout}>
                    <Image source={{ uri: provider.image }} style={styles.providerImage} />
                    
                    <View style={styles.providerInfo}>
                      <Text style={styles.providerName}>{provider.name}</Text>
                      <Text style={styles.providerType}>{getProviderType(provider)} Servicing</Text>
                      
                      <View style={{height: 15}} />
                      
                      <View style={styles.providerFooter}>
                        <View>
                          <Text style={styles.footerLabel}>Category:</Text>
                          <Text style={styles.footerValue}>{getProviderType(provider)}</Text>
                        </View>
                      </View>
                      
                      <View style={[styles.providerFooter, {marginTop: 10}]}>
                        <View>
                          <Text style={styles.footerLabel}>Delivery Time:</Text>
                          <Text style={styles.footerValue}>1 Days</Text>
                        </View>
                        <View style={{alignItems: 'flex-end'}}>
                          <Text style={styles.footerLabel}>Min Price:</Text>
                          <Text style={styles.priceText}>₹{getMinPriceInr(provider)}</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
          
          {filteredProviders.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={48} color={theme.colors.border} />
              <Text style={styles.emptyText}>No services found</Text>
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
      
      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  container: {
    flex: 1,
  },
  searchTopBar: {
    flexDirection: isLarge ? 'row' : 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 15,
  },
  categoryChip: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 5,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  categoryChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    fontWeight: '600',
    color: '#333',
  },
  categoryTextActive: {
    color: '#fff',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 5,
    width: isLarge ? 300 : '90%',
    height: 40,
    overflow: 'hidden',
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 15,
  },
  searchIconBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 15,
    height: '100%',
    justifyContent: 'center',
  },
  resultsSection: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  resultsSectionWeb: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  gridContainer: {
    flexDirection: isLarge ? 'row' : 'column',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 20,
  },
  cardWrapper: {
    width: '100%',
    marginBottom: 20,
  },
  cardWrapperWeb: {
    width: '48%',
  },
  providerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    ...theme.shadows.card,
  },
  cardLayout: {
    flexDirection: 'row',
  },
  providerImage: {
    width: 140,
    height: 140,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },
  providerInfo: {
    flex: 1,
    padding: 15,
    justifyContent: 'center',
  },
  providerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  providerType: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  providerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerLabel: {
    fontSize: 12,
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  footerValue: {
    fontSize: 12,
    color: theme.colors.primary,
  },
  priceText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 16,
    color: theme.colors.textMuted,
  }
});