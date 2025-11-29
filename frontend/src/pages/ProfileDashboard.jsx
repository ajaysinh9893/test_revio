import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { 
  Building2, CreditCard, Calendar, CheckCircle2, AlertCircle, Mail, Phone, LifeBuoy,
  Star, ThumbsUp, ThumbsDown, MessageSquare, TrendingUp, TrendingDown, Minus, RefreshCw, LogOut, Edit,
  BarChart3, Shield, Settings, QrCode, Lightbulb, HelpCircle
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfileDashboard = () => {
  const [activeSection, setActiveSection] = useState("google-reviews");
  const [business, setBusiness] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTicketDialog, setShowTicketDialog] = useState(false);
  const [ticketData, setTicketData] = useState({
    subject: "",
    description: "",
    priority: "medium"
  });
  
  // Google Business data
  const [googleVerifying, setGoogleVerifying] = useState(false);
  const [googleReviews, setGoogleReviews] = useState([]);
  const [googleKeywords, setGoogleKeywords] = useState({ positive: [], negative: [] });
  const [googleMetrics, setGoogleMetrics] = useState(null);
  const [googleInsights, setGoogleInsights] = useState(null);
  const [ratingFilter, setRatingFilter] = useState('all');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  
  // Reply dialog
  const [showReplyDialog, setShowReplyDialog] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [suggestedReply, setSuggestedReply] = useState('');
  const [replyText, setReplyText] = useState('');
  const [generatingReply, setGeneratingReply] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  
  // Logout confirmation
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  
  // Edit business dialog
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    email: '',
    phone: '',
    address: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);
  
  // Tips Modal State
  const [showTipsModal, setShowTipsModal] = useState(false);
  const [selectedKeyword, setSelectedKeyword] = useState(null);
  const [keywordTips, setKeywordTips] = useState([]);
  const [loadingTips, setLoadingTips] = useState(false);
  
  // Google Business Profile state
  const [googleProfile, setGoogleProfile] = useState(null);
  const [showGoogleProfileDialog, setShowGoogleProfileDialog] = useState(false);
  const [googleProfileForm, setGoogleProfileForm] = useState({
    name: '',
    category: '',
    phone: '',
    website: '',
    address: {
      street: '',
      city: '',
      province: '',
      postal_code: ''
    },
    hours: {
      monday: { open: '09:00', close: '17:00' },
      tuesday: { open: '09:00', close: '17:00' },
      wednesday: { open: '09:00', close: '17:00' },
      thursday: { open: '09:00', close: '17:00' },
      friday: { open: '09:00', close: '17:00' },
      saturday: { open: '10:00', close: '16:00' },
      sunday: { closed: true }
    },
    service_areas: [],
    attributes: {
      accessibility: [],
      payment_options: []
    }
  });
  const [savingGoogleProfile, setSavingGoogleProfile] = useState(false);

  // Business Registration Edit state
  const [showRegistrationDialog, setShowRegistrationDialog] = useState(false);
  const [registrationForm, setRegistrationForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    category: '',
    google_place_id: '',
    owner_email: ''
  });
  const [savingRegistration, setSavingRegistration] = useState(false);
  
  const navigate = useNavigate();

  const sidebarSections = [
    { id: "google-reviews", label: "Google Reviews", icon: Star },
    { id: "business-info", label: "Google Business Info", icon: Building2 },
    { id: "subscription", label: "Subscription", icon: CreditCard },
    { id: "qr-code", label: "QR Code", icon: QrCode },
    { id: "faqs", label: "FAQs", icon: HelpCircle },
    { id: "support", label: "Support", icon: LifeBuoy },
  ];

  const accountItems = [
    { id: "account-settings", label: "Account Settings", icon: Settings },
    { id: "logout", label: "Logout", icon: LogOut },
  ];

  // Get business ID from URL or localStorage
  const businessId = new URLSearchParams(window.location.search).get('id') || localStorage.getItem('business_id');

  useEffect(() => {
    if (businessId) {
      fetchBusinessData();
      fetchSubscriptionStatus();
      fetchPaymentHistory();
      fetchGoogleProfile(); // Auto-load Google profile data
    } else {
      navigate('/');
    }
  }, [businessId]);

  // Auto-fetch Google profile when activeSection changes to business-info
  useEffect(() => {
    if (activeSection === 'business-info' && businessId && !googleProfile) {
      fetchGoogleProfile();
    }
  }, [activeSection, businessId, googleProfile]);

  useEffect(() => {
    // Load Google data if business is verified
    if (business?.google_verified && business?.google_location_name) {
      loadGoogleData();
    }
  }, [business]);

  // Auto-apply filters when they change
  useEffect(() => {
    if (business?.google_verified && business?.google_location_name) {
      loadGoogleReviews();
    }
  }, [ratingFilter, searchKeyword, sortBy]);

  const fetchBusinessData = async () => {
    try {
      const response = await axios.get(`${API}/business/${businessId}`);
      setBusiness(response.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load business data");
    }
  };

  const fetchSubscriptionStatus = async () => {
    try {
      const response = await axios.get(`${API}/subscription/status/${businessId}`);
      setSubscription(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentHistory = async () => {
    try {
      const response = await axios.get(`${API}/subscription/payment-history/${businessId}`);
      setPayments(response.data.payments || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleBuySubscription = () => {
    navigate(`/subscribe?business_id=${businessId}`);
  };


  // Google Business functions
  const initiateGoogleVerification = async () => {
    try {
      setGoogleVerifying(true);
      const response = await fetch(`${API}/auth/google/initiate?business_id=${businessId}`);
      const data = await response.json();

      // Open popup for OAuth
      const popup = window.open(
        data.authorization_url,
        'Google Authorization',
        'width=600,height=700'
      );

      // Listen for messages from popup
      const handleMessage = async (event) => {
        if (event.data.type === 'GOOGLE_AUTH_SUCCESS') {
          window.removeEventListener('message', handleMessage);
          toast.success('Google verification successful!');
          // Reload business data and Google data
          await fetchBusinessData();
          setTimeout(() => loadGoogleData(), 1000);
        } else if (event.data.type === 'GOOGLE_AUTH_ERROR') {
          window.removeEventListener('message', handleMessage);
          toast.error(`Verification failed: ${event.data.error}`);
        }
        setGoogleVerifying(false);
      };

      window.addEventListener('message', handleMessage);
    } catch (error) {
      console.error('Error initiating Google auth:', error);
      toast.error('Failed to initiate Google authorization');
      setGoogleVerifying(false);
    }
  };

  const loadGoogleData = async () => {
    try {
      // Load all Google data
      await Promise.all([
        loadGoogleReviews(),
        loadGoogleKeywords(),
        loadGoogleMetrics()
      ]);
    } catch (error) {
      console.error('Error loading Google data:', error);
    }
  };

  const loadGoogleReviews = async () => {
    try {
      const params = new URLSearchParams();
      if (ratingFilter !== 'all') params.append('rating_filter', ratingFilter);
      if (searchKeyword) params.append('keyword', searchKeyword);
      params.append('sort_by', sortBy);
      
      const response = await fetch(
        `${API}/google/reviews-filtered/${businessId}?${params.toString()}`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setGoogleReviews(data.reviews);
          return;
        }
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
    }
    
    // Fallback to dummy data with client-side filtering
    let reviews = getDummyReviews();
    
    // Apply rating filter
    if (ratingFilter !== 'all') {
      const rating = parseInt(ratingFilter);
      reviews = reviews.filter(r => r.rating === rating);
    }
    
    // Apply keyword search
    if (searchKeyword && searchKeyword.trim()) {
      const keyword = searchKeyword.toLowerCase();
      reviews = reviews.filter(r => 
        r.comment.toLowerCase().includes(keyword) ||
        r.reviewer_name.toLowerCase().includes(keyword)
      );
    }
    
    // Apply sorting
    if (sortBy === 'newest') {
      reviews.sort((a, b) => new Date(b.create_time) - new Date(a.create_time));
    } else if (sortBy === 'oldest') {
      reviews.sort((a, b) => new Date(a.create_time) - new Date(b.create_time));
    } else if (sortBy === 'highest') {
      reviews.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'lowest') {
      reviews.sort((a, b) => a.rating - b.rating);
    }
    
    setGoogleReviews(reviews);
  };

  const loadGoogleKeywords = async () => {
    try {
      const response = await fetch(`${API}/google/keywords/${businessId}`);
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setGoogleKeywords(data.keywords);
          setGoogleInsights(data.insights);
          return;
        }
      }
    } catch (error) {
      console.error('Error loading keywords:', error);
    }
    // Fallback to dummy data
    setGoogleKeywords({
      positive: [
        { word: 'excellent', count: 28 },
        { word: 'friendly', count: 24 },
        { word: 'delicious', count: 22 }
      ],
      negative: [
        { word: 'slow', count: 8 },
        { word: 'expensive', count: 6 }
      ]
    });
    setGoogleInsights({
      total_reviews: 85,
      positive_reviews: 68,
      negative_reviews: 9,
      positive_percentage: 80,
      negative_percentage: 10.6
    });
  };

  const loadGoogleMetrics = async () => {
    try {
      const response = await fetch(`${API}/google/metrics/${businessId}`);
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setGoogleMetrics(data.metrics);
          return;
        }
      }
    } catch (error) {
      console.error('Error loading metrics:', error);
    }
    // Fallback to dummy data
    setGoogleMetrics({
      average_rating: 4.6,
      total_reviews: 85,
      recent_count: 12,
      trend: 0.3,
      trend_direction: 'up'
    });
  };

  const getDummyReviews = () => {
    return [
      {
        review_id: '1',
        reviewer_name: 'Sarah Johnson',
        rating: 5,
        comment: 'Amazing coffee shop! The baristas are super friendly and the atmosphere is perfect for working.',
        create_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        has_reply: true,
        reply_comment: 'Thank you so much for the kind words, Sarah!'
      },
      {
        review_id: '2',
        reviewer_name: 'Michael Chen',
        rating: 4,
        comment: 'Great place for a quick coffee. Service is usually fast, though it can get crowded during lunch hours.',
        create_time: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        has_reply: true,
        reply_comment: 'Thanks for your feedback, Michael!'
      },
      {
        review_id: '3',
        reviewer_name: 'Emily Rodriguez',
        rating: 5,
        comment: 'This is my favorite coffee spot in the area! The staff remembers my order and always greets me with a smile.',
        create_time: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        has_reply: false
      },
      {
        review_id: '4',
        reviewer_name: 'David Thompson',
        rating: 2,
        comment: 'Waited 20 minutes for my coffee during the morning rush. The drink was good but the wait time was frustrating.',
        create_time: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        has_reply: true,
        reply_comment: 'We sincerely apologize for the long wait, David.'
      },
      {
        review_id: '5',
        reviewer_name: 'Lisa Park',
        rating: 5,
        comment: 'Absolutely love this place! Best cold brew in town. The outdoor seating is lovely and the vibe is very relaxed.',
        create_time: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
        has_reply: false
      }
    ];
  };

  const handleReplyClick = (review) => {
    setSelectedReview(review);
    setSuggestedReply('');
    setReplyText('');
    setShowReplyDialog(true);
  };

  const generateAIReply = async () => {
    try {
      setGeneratingReply(true);
      const response = await axios.post(`${API}/google/generate-reply`, {
        reviewer_name: selectedReview.reviewer_name,
        rating: selectedReview.rating,
        comment: selectedReview.comment,
        business_name: business?.name || 'our business'
      });
      
      if (response.data.success) {
        const reply = response.data.suggested_reply;
        setSuggestedReply(reply);
        setReplyText(reply);
        toast.success('AI reply generated! You can edit it before sending.');
      }
    } catch (error) {
      console.error('Error generating reply:', error);
      toast.error('Failed to generate reply. Please try again.');
    } finally {
      setGeneratingReply(false);
    }
  };

  const sendReply = async () => {
    if (!replyText.trim()) {
      toast.error('Please enter a reply');
      return;
    }
    
    try {
      setSendingReply(true);
      const response = await axios.post(
        `${API}/google/post-reply/${businessId}/${selectedReview.review_id}`,
        { reply_text: replyText }
      );
      
      if (response.data.success) {
        if (response.data.demo_mode) {
          toast.success('Reply saved! Please verify your Google Business Profile to post live replies.');
        } else if (response.data.warning) {
          toast.warning(response.data.message);
        } else {
          toast.success('Reply sent successfully to Google!');
        }
        setShowReplyDialog(false);
        // Reload reviews
        await loadGoogleReviews();
      }
    } catch (error) {
      console.error('Error sending reply:', error);
      const errorMsg = error.response?.data?.detail || 'Failed to send reply. Please try again.';
      toast.error(errorMsg);
    } finally {
      setSendingReply(false);
    }
  };


  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/tickets/create`, {
        business_id: businessId,
        ...ticketData
      });
      toast.success("Support ticket created! We'll get back to you soon.");
      setShowTicketDialog(false);
      setTicketData({ subject: "", description: "", priority: "medium" });
    } catch (error) {
      console.error(error);
      toast.error("Failed to create ticket");
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: { color: "bg-green-100 text-green-800", icon: CheckCircle2, text: "Active" },
      expired: { color: "bg-red-100 text-red-800", icon: AlertCircle, text: "Expired" },
      trial: { color: "bg-blue-100 text-blue-800", icon: Calendar, text: "Trial" },
      none: { color: "bg-gray-100 text-gray-800", icon: AlertCircle, text: "No Subscription" }
    };
    
    const badge = badges[status] || badges.none;
    const Icon = badge.icon;
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${badge.color}`}>
        <Icon className="w-4 h-4" />
        {badge.text}
      </span>
    );
  };

  const handleLogout = () => {
    // Clear all business-related data from localStorage
    localStorage.removeItem('business_id');
    localStorage.removeItem('business_email');
    
    // Show success message
    toast.success("Logged out successfully");
    
    // Navigate to home/login page
    navigate('/');
  };

  const handleSectionClick = (sectionId) => {
    if (sectionId === "logout") {
      setShowLogoutDialog(true);
      return;
    }
    if (sectionId === "qr-code") {
      navigate('/qr-code', { state: { business } });
      return;
    }
    setActiveSection(sectionId);
  };

  const handleEditClick = () => {
    if (business) {
      setEditForm({
        name: business.name || '',
        category: business.category || '',
        email: business.email || business.owner_email || '',
        phone: business.phone || '',
        address: business.address || ''
      });
      setShowEditDialog(true);
    }
  };

  const handleEditSave = async () => {
    try {
      setSavingEdit(true);
      
      const response = await axios.put(
        `${API}/business/${businessId}`,
        editForm
      );
      
      if (response.data) {
        toast.success("Business information updated successfully!");
        setShowEditDialog(false);
        // Refresh business data
        fetchBusinessData();
      }
    } catch (error) {
      console.error("Error updating business:", error);
      toast.error(error.response?.data?.detail || "Failed to update business information");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleKeywordClick = async (keyword, sentiment) => {
    setSelectedKeyword({ ...keyword, sentiment });
    setShowTipsModal(true);
    setLoadingTips(true);
    
    try {
      const response = await fetch(`${API}/google/keyword-tips`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          keyword: keyword.word,
          count: keyword.count,
          sentiment: sentiment,
          business_name: business?.name || 'your business',
          business_category: business?.category || 'business'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setKeywordTips(data.tips);
        } else {
          throw new Error('Failed to generate tips');
        }
      } else {
        throw new Error('Failed to generate tips');
      }
    } catch (error) {
      console.error('Error fetching tips:', error);
      toast.error('Failed to generate tips. Please try again.');
      setKeywordTips(['Unable to generate tips at the moment. Please try again later.']);
    } finally {
      setLoadingTips(false);
    }
  };

  const fetchGoogleProfile = async () => {
    if (!businessId) return;
    
    try {
      const response = await axios.get(`${API}/google/business-profile/${businessId}`);
      if (response.data.success) {
        setGoogleProfile(response.data.profile);
        setGoogleProfileForm(response.data.profile);
      }
    } catch (error) {
      console.error('Error fetching Google profile:', error);
      // Set empty profile if error
      setGoogleProfile(null);
    }
  };

  const handleGoogleProfileEdit = () => {
    if (googleProfile) {
      setShowGoogleProfileDialog(true);
    } else {
      toast.error('Google Business Profile data not available');
    }
  };

  const handleGoogleProfileSave = async () => {
    try {
      setSavingGoogleProfile(true);
      
      const response = await axios.put(
        `${API}/google/business-profile/${businessId}`,
        googleProfileForm
      );
      
      if (response.data.success) {
        toast.success(response.data.demo_mode 
          ? 'Profile updates saved! Connect Google API for live updates.'
          : 'Google Business Profile updated successfully!'
        );
        setShowGoogleProfileDialog(false);
        setGoogleProfile(googleProfileForm);
      }
    } catch (error) {
      console.error("Error updating Google profile:", error);
      toast.error(error.response?.data?.detail || "Failed to update Google Business Profile");
    } finally {
      setSavingGoogleProfile(false);
    }
  };

  const handleRegistrationEdit = () => {
    if (business) {
      setRegistrationForm({
        name: business.name || '',
        email: business.email || '',
        phone: business.phone || '',
        address: business.address || '',
        category: business.category || '',
        google_place_id: business.google_place_id || '',
        owner_email: business.owner_email || ''
      });
      setShowRegistrationDialog(true);
    }
  };

  const handleRegistrationSave = async () => {
    try {
      setSavingRegistration(true);
      
      const response = await axios.put(
        `${API}/business/registration/${businessId}`,
        registrationForm
      );
      
      if (response.data.success) {
        toast.success('Business registration updated successfully!');
        setShowRegistrationDialog(false);
        // Update business state with new data
        setBusiness(response.data.business);
        // Refresh Google profile data if Google Place ID changed
        if (registrationForm.google_place_id !== business.google_place_id) {
          fetchGoogleProfile();
        }
      }
    } catch (error) {
      console.error("Error updating business registration:", error);
      toast.error(error.response?.data?.detail || "Failed to update business registration");
    } finally {
      setSavingRegistration(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const renderMainContent = () => {
    switch (activeSection) {
      case "google-reviews":
        return (
          <GoogleReviewsContent 
            business={business}
            googleReviews={googleReviews}
            googleKeywords={googleKeywords}
            googleMetrics={googleMetrics}
            googleInsights={googleInsights}
            ratingFilter={ratingFilter}
            setRatingFilter={setRatingFilter}
            searchKeyword={searchKeyword}
            setSearchKeyword={setSearchKeyword}
            sortBy={sortBy}
            setSortBy={setSortBy}
            renderStars={renderStars}
            loadGoogleData={loadGoogleData}
            initiateGoogleVerification={initiateGoogleVerification}
            googleVerifying={googleVerifying}
            handleReplyClick={handleReplyClick}
            onKeywordClick={handleKeywordClick}
          />
        );
      case "business-info":
        return <BusinessInfoContent business={business} onEdit={handleEditClick} onGoogleProfileEdit={handleGoogleProfileEdit} googleProfile={googleProfile} />;
      case "subscription":
        return <SubscriptionContent subscription={subscription} payments={payments} handleBuySubscription={handleBuySubscription} getStatusBadge={getStatusBadge} />;
      case "faqs":
        return <FAQsContent />;
      case "support":
        return <SupportContent onCreateTicket={() => setShowTicketDialog(true)} />;
      case "account-settings":
        return <AccountSettingsContent business={business} onRegistrationEdit={handleRegistrationEdit} />;
      default:
        return (
          <GoogleReviewsContent 
            business={business}
            googleReviews={googleReviews}
            googleKeywords={googleKeywords}
            googleMetrics={googleMetrics}
            googleInsights={googleInsights}
            ratingFilter={ratingFilter}
            setRatingFilter={setRatingFilter}
            searchKeyword={searchKeyword}
            setSearchKeyword={setSearchKeyword}
            sortBy={sortBy}
            setSortBy={setSortBy}
            renderStars={renderStars}
            loadGoogleData={loadGoogleData}
            initiateGoogleVerification={initiateGoogleVerification}
            googleVerifying={googleVerifying}
            handleReplyClick={handleReplyClick}
            onKeywordClick={handleKeywordClick}
          />
        );
    }
  };

  return (
    <div className="flex h-screen bg-gray-50" data-testid="profile-dashboard">
      {/* Left Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                {business?.name ? business.name.substring(0, 12) + "..." : "Business"}
              </h1>
              <p className="text-xs text-gray-500">Dashboard</p>
            </div>
          </div>
        </div>

        {/* Main Sections */}
        <div className="flex-1 p-4">
          <div className="space-y-2">
            {sidebarSections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              
              return (
                <button
                  key={section.id}
                  onClick={() => handleSectionClick(section.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-xl transition-all duration-200 ${
                    isActive 
                      ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-sm" 
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                  data-testid={`section-${section.id}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{section.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Menu */}
        <div className="p-4 border-t border-gray-200">
          <div className="space-y-2">
            {accountItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleSectionClick(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-xl transition-all duration-200 ${
                    isActive 
                      ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-sm" 
                      : item.id === "logout" 
                        ? "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                  data-testid={`account-${item.id}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Content Area */}
        <div className="flex-1 overflow-auto p-8">
          {renderMainContent()}
        </div>
      </div>

      {/* All existing dialogs remain the same */}
      
      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Logout</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to logout? You will need to login again to access your dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout} data-testid="confirm-logout-btn">
              Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Business Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Business Information</DialogTitle>
            <DialogDescription>
              Update your business details below
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Business Name</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter business name"
                  data-testid="edit-business-name"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Input
                  value={editForm.category}
                  onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g., Restaurant, Retail"
                  data-testid="edit-business-category"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Email</Label>
                <Input
                  value={editForm.email}
                  onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="business@example.com"
                  data-testid="edit-business-email"
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Phone number"
                  data-testid="edit-business-phone"
                />
              </div>
            </div>
            <div>
              <Label>Address</Label>
              <Textarea
                value={editForm.address}
                onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Full business address"
                rows={3}
                data-testid="edit-business-address"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditSave} disabled={savingEdit} data-testid="save-business-edit">
              {savingEdit ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Support Ticket Dialog */}
      <Dialog open={showTicketDialog} onOpenChange={setShowTicketDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Support Ticket</DialogTitle>
            <DialogDescription>
              Describe your issue and we'll get back to you as soon as possible.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Subject</Label>
              <Input
                value={ticketData.subject}
                onChange={(e) => setTicketData({ ...ticketData, subject: e.target.value })}
                placeholder="Brief description of your issue"
                data-testid="ticket-subject"
              />
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={ticketData.priority} onValueChange={(val) => setTicketData({ ...ticketData, priority: val })}>
                <SelectTrigger data-testid="ticket-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={ticketData.description}
                onChange={(e) => setTicketData({ ...ticketData, description: e.target.value })}
                placeholder="Please provide detailed information about your issue..."
                rows={4}
                data-testid="ticket-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTicketDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateTicket} data-testid="submit-ticket">
              Create Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Google Business Profile Dialog */}
      <Dialog open={showGoogleProfileDialog} onOpenChange={setShowGoogleProfileDialog}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Google Business Profile Settings</DialogTitle>
            <DialogDescription>
              Update your Google Business Profile information
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4 px-1">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Business Name</Label>
                  <Input
                    value={googleProfileForm.name}
                    onChange={(e) => setGoogleProfileForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter business name"
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <Input
                    value={googleProfileForm.category}
                    onChange={(e) => setGoogleProfileForm(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="e.g., Restaurant, Retail"
                  />
                </div>
                <div>
                  <Label>Phone Number</Label>
                  <Input
                    value={googleProfileForm.phone}
                    onChange={(e) => setGoogleProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div>
                  <Label>Website URL</Label>
                  <Input
                    value={googleProfileForm.website}
                    onChange={(e) => setGoogleProfileForm(prev => ({ ...prev, website: e.target.value }))}
                    placeholder="https://www.example.com"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Address</h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <Label>Street Address</Label>
                  <Input
                    value={googleProfileForm.address.street}
                    onChange={(e) => setGoogleProfileForm(prev => ({ 
                      ...prev, 
                      address: { ...prev.address, street: e.target.value }
                    }))}
                    placeholder="123 Main Street"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>City</Label>
                    <Input
                      value={googleProfileForm.address.city}
                      onChange={(e) => setGoogleProfileForm(prev => ({ 
                        ...prev, 
                        address: { ...prev.address, city: e.target.value }
                      }))}
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <Label>Province/State</Label>
                    <Input
                      value={googleProfileForm.address.province}
                      onChange={(e) => setGoogleProfileForm(prev => ({ 
                        ...prev, 
                        address: { ...prev.address, province: e.target.value }
                      }))}
                      placeholder="Province/State"
                    />
                  </div>
                  <div>
                    <Label>Postal Code</Label>
                    <Input
                      value={googleProfileForm.address.postal_code}
                      onChange={(e) => setGoogleProfileForm(prev => ({ 
                        ...prev, 
                        address: { ...prev.address, postal_code: e.target.value }
                      }))}
                      placeholder="A1B 2C3"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Business Hours */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Business Hours</h3>
              <div className="space-y-3">
                {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => (
                  <div key={day} className="flex items-center gap-4">
                    <div className="w-24">
                      <Label className="capitalize">{day}</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="checkbox"
                        className="w-4 h-4"
                        checked={!googleProfileForm.hours[day]?.closed}
                        onChange={(e) => {
                          const isOpen = e.target.checked;
                          setGoogleProfileForm(prev => ({
                            ...prev,
                            hours: {
                              ...prev.hours,
                              [day]: isOpen 
                                ? { open: '09:00', close: '17:00' }
                                : { closed: true }
                            }
                          }));
                        }}
                      />
                      <span className="text-sm">Open</span>
                    </div>
                    {!googleProfileForm.hours[day]?.closed && (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={googleProfileForm.hours[day]?.open || '09:00'}
                          onChange={(e) => setGoogleProfileForm(prev => ({
                            ...prev,
                            hours: {
                              ...prev.hours,
                              [day]: { ...prev.hours[day], open: e.target.value }
                            }
                          }))}
                          className="w-32"
                        />
                        <span>to</span>
                        <Input
                          type="time"
                          value={googleProfileForm.hours[day]?.close || '17:00'}
                          onChange={(e) => setGoogleProfileForm(prev => ({
                            ...prev,
                            hours: {
                              ...prev.hours,
                              [day]: { ...prev.hours[day], close: e.target.value }
                            }
                          }))}
                          className="w-32"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Service Areas */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Service Areas</h3>
              <Textarea
                value={Array.isArray(googleProfileForm.service_areas) ? googleProfileForm.service_areas.join(', ') : ''}
                onChange={(e) => setGoogleProfileForm(prev => ({ 
                  ...prev, 
                  service_areas: e.target.value.split(',').map(area => area.trim()).filter(Boolean)
                }))}
                placeholder="e.g., Local delivery, Online services, Within 50km radius"
                rows={2}
              />
            </div>

            {/* Attributes */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Profile Attributes</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Accessibility Features</Label>
                  <Textarea
                    value={Array.isArray(googleProfileForm.attributes.accessibility) ? googleProfileForm.attributes.accessibility.join(', ') : ''}
                    onChange={(e) => setGoogleProfileForm(prev => ({ 
                      ...prev, 
                      attributes: {
                        ...prev.attributes,
                        accessibility: e.target.value.split(',').map(item => item.trim()).filter(Boolean)
                      }
                    }))}
                    placeholder="e.g., Wheelchair accessible, Accessible parking"
                    rows={2}
                  />
                </div>
                <div>
                  <Label>Payment Options</Label>
                  <Textarea
                    value={Array.isArray(googleProfileForm.attributes.payment_options) ? googleProfileForm.attributes.payment_options.join(', ') : ''}
                    onChange={(e) => setGoogleProfileForm(prev => ({ 
                      ...prev, 
                      attributes: {
                        ...prev.attributes,
                        payment_options: e.target.value.split(',').map(item => item.trim()).filter(Boolean)
                      }
                    }))}
                    placeholder="e.g., Credit cards, Cash, Digital payments, Contactless"
                    rows={2}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="border-t pt-4 mt-4 bg-white sticky bottom-0">
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowGoogleProfileDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleGoogleProfileSave} disabled={savingGoogleProfile}>
                {savingGoogleProfile ? "Updating..." : "Update Profile"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reply Dialog */}
      <Dialog open={showReplyDialog} onOpenChange={setShowReplyDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Reply to Review</DialogTitle>
            <DialogDescription>
              Respond to {selectedReview?.reviewer_name}'s review
            </DialogDescription>
          </DialogHeader>
          
          {selectedReview && (
            <div className="space-y-4 py-4">
              {/* Review Display */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {selectedReview.reviewer_name?.[0]?.toUpperCase() || 'A'}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{selectedReview.reviewer_name}</p>
                    <div className="flex">
                      {renderStars(selectedReview.rating)}
                    </div>
                  </div>
                </div>
                <p className="text-gray-700 text-sm">{selectedReview.comment}</p>
              </div>

              {/* AI Reply Generation */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Your Reply</Label>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={generateAIReply}
                    disabled={generatingReply}
                  >
                    {generatingReply ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Lightbulb className="w-4 h-4 mr-2" />
                        Generate AI Reply
                      </>
                    )}
                  </Button>
                </div>
                
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply to this review..."
                  rows={4}
                  className="resize-none"
                />
                
                {suggestedReply && (
                  <div className="text-xs text-gray-500">
                    💡 AI-generated reply ready! You can edit it before sending.
                  </div>
                )}
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReplyDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={sendReply} 
              disabled={sendingReply || !replyText.trim()}
            >
              {sendingReply ? "Sending..." : "Send Reply"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tips Modal */}
      <Dialog open={showTipsModal} onOpenChange={setShowTipsModal}>
        <DialogContent className="sm:max-w-md" data-testid="tips-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className={`w-5 h-5 ${
                selectedKeyword?.sentiment === 'positive' ? 'text-green-600' : 'text-red-600'
              }`} />
              <span className="capitalize">{selectedKeyword?.word}</span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            {loadingTips ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
                <span className="ml-2 text-sm text-gray-600">Generating tips...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-sm text-gray-600 mb-4">
                  Mentioned {selectedKeyword?.count} times in {selectedKeyword?.sentiment} reviews
                </div>
                
                {keywordTips.length > 0 ? (
                  keywordTips.map((tip, index) => (
                    <div 
                      key={index} 
                      className={`p-4 rounded-lg border-l-4 ${
                        selectedKeyword?.sentiment === 'positive' 
                          ? 'bg-green-50 border-green-400' 
                          : 'bg-red-50 border-red-400'
                      }`}
                      data-testid={`tip-${index}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold text-white ${
                          selectedKeyword?.sentiment === 'positive' ? 'bg-green-600' : 'bg-red-600'
                        }`}>
                          {index + 1}
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed flex-1">
                          {tip.replace(/^\d+\.\s*/, '')}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">No tips available</p>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="flex justify-end pt-4 border-t">
            <Button 
              onClick={() => setShowTipsModal(false)}
              variant="outline"
              data-testid="close-tips-modal"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Business Registration Edit Dialog */}
      <Dialog open={showRegistrationDialog} onOpenChange={setShowRegistrationDialog}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Business Registration</DialogTitle>
            <DialogDescription>
              Update your complete business registration information
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4 px-1">
            {/* Basic Business Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Business Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Business Name *</Label>
                  <Input
                    value={registrationForm.name}
                    onChange={(e) => setRegistrationForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter business name"
                    data-testid="edit-business-name"
                  />
                </div>
                <div>
                  <Label>Category *</Label>
                  <Select value={registrationForm.category} onValueChange={(val) => setRegistrationForm(prev => ({ ...prev, category: val }))}>
                    <SelectTrigger data-testid="edit-business-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="restaurant">Restaurant</SelectItem>
                      <SelectItem value="cafe">Cafe</SelectItem>
                      <SelectItem value="retail">Retail Store</SelectItem>
                      <SelectItem value="services">Professional Services</SelectItem>
                      <SelectItem value="health">Healthcare</SelectItem>
                      <SelectItem value="beauty">Beauty & Spa</SelectItem>
                      <SelectItem value="automotive">Automotive</SelectItem>
                      <SelectItem value="education">Education</SelectItem>
                      <SelectItem value="entertainment">Entertainment</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Contact Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Business Email *</Label>
                  <Input
                    type="email"
                    value={registrationForm.email}
                    onChange={(e) => setRegistrationForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="business@example.com"
                    data-testid="edit-business-email"
                  />
                </div>
                <div>
                  <Label>Phone Number *</Label>
                  <Input
                    value={registrationForm.phone}
                    onChange={(e) => setRegistrationForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+1 (555) 123-4567"
                    data-testid="edit-business-phone"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Business Address</h3>
              <div>
                <Label>Full Address *</Label>
                <Textarea
                  value={registrationForm.address}
                  onChange={(e) => setRegistrationForm(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="123 Main Street, City, Province/State, Postal Code, Country"
                  rows={3}
                  data-testid="edit-business-address"
                />
              </div>
            </div>

            {/* Google Integration */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Google Integration</h3>
              <div>
                <Label>Google Place ID</Label>
                <Input
                  value={registrationForm.google_place_id}
                  onChange={(e) => setRegistrationForm(prev => ({ ...prev, google_place_id: e.target.value }))}
                  placeholder="ChIJN1t_tDeuEmsRUsoyG83frY4"
                  data-testid="edit-google-place-id"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Find your Google Place ID at: <a href="https://developers.google.com/maps/documentation/places/web-service/place-id" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Place ID Finder</a>
                </p>
              </div>
            </div>

            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Account Information</h3>
              <div>
                <Label>Owner Email</Label>
                <Input
                  type="email"
                  value={registrationForm.owner_email}
                  onChange={(e) => setRegistrationForm(prev => ({ ...prev, owner_email: e.target.value }))}
                  placeholder="owner@example.com"
                  data-testid="edit-owner-email"
                />
              </div>
            </div>
          </div>
          <div className="border-t pt-4 mt-4 bg-white sticky bottom-0">
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowRegistrationDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleRegistrationSave} disabled={savingRegistration} data-testid="save-registration">
                {savingRegistration ? "Updating..." : "Update Registration"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Keyword Badge Component with Tips functionality
const KeywordBadge = ({ keyword, sentiment, onKeywordClick }) => (
  <TooltipProvider>
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>
        <div 
          className={`cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-sm ${
            sentiment === 'positive' 
              ? 'hover:bg-green-100' 
              : 'hover:bg-red-100'
          }`}
          onClick={() => onKeywordClick(keyword, sentiment)}
          data-testid={`keyword-${sentiment}-${keyword.word}`}
        >
          <Badge 
            variant="secondary" 
            className={`${
              sentiment === 'positive' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}
          >
            {keyword.word} ({keyword.count})
          </Badge>
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <p>See Tips</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

// Content Components
const GoogleReviewsContent = ({ 
  business, googleReviews, googleKeywords, googleMetrics, googleInsights,
  ratingFilter, setRatingFilter, searchKeyword, setSearchKeyword, sortBy, setSortBy, 
  renderStars, loadGoogleData, initiateGoogleVerification, googleVerifying, handleReplyClick,
  onKeywordClick
}) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900">Google Reviews & Insights</h2>
      <p className="text-gray-600">Monitor your Google reviews and business performance</p>
    </div>

    {business?.google_verified && business?.google_location_name ? (
      <div className="space-y-6">
        {/* Metrics Cards */}
        {googleMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Average Rating</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {googleMetrics.average_rating?.toFixed(1) || '0.0'}
                    </p>
                    <div className="flex mt-1">
                      {renderStars(Math.round(googleMetrics.average_rating || 0))}
                    </div>
                  </div>
                  <Star className="w-8 h-8 text-amber-500 fill-amber-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Reviews</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {googleMetrics.total_reviews || 0}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {googleMetrics.recent_count || 0} this month
                    </p>
                  </div>
                  <MessageSquare className="w-8 h-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Rating Trend</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {googleMetrics.trend >= 0 ? '+' : ''}{googleMetrics.trend?.toFixed(2) || '0.00'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">vs last month</p>
                  </div>
                  {googleMetrics.trend_direction === 'up' ? (
                    <TrendingUp className="w-8 h-8 text-green-600" />
                  ) : googleMetrics.trend_direction === 'down' ? (
                    <TrendingDown className="w-8 h-8 text-red-600" />
                  ) : (
                    <Minus className="w-8 h-8 text-gray-600" />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Sentiment</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {googleInsights?.positive_percentage?.toFixed(0) || 0}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Positive</p>
                  </div>
                  <ThumbsUp className="w-8 h-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Keywords */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ThumbsUp className="w-5 h-5 text-green-600" />
                Top Positive Words
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {googleKeywords.positive.slice(0, 8).map((kw, idx) => (
                  <KeywordBadge 
                    key={idx}
                    keyword={kw}
                    sentiment="positive"
                    onKeywordClick={onKeywordClick}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ThumbsDown className="w-5 h-5 text-red-600" />
                Top Negative Words
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {googleKeywords.negative.slice(0, 8).map((kw, idx) => (
                  <KeywordBadge 
                    key={idx}
                    keyword={kw}
                    sentiment="negative"
                    onKeywordClick={onKeywordClick}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Reviews Section with Advanced Filters */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">Customer Reviews</CardTitle>
                <CardDescription>View and respond to customer feedback</CardDescription>
              </div>
              <Button 
                variant="outline"
                onClick={loadGoogleData}
                data-testid="refresh-google-btn"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Advanced Filters */}
            <div className="flex flex-wrap gap-3 mb-6">
              <Input
                placeholder="Search reviews..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="max-w-xs"
                data-testid="search-reviews-input"
              />
              
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger className="w-[140px]" data-testid="rating-filter-select">
                  <SelectValue placeholder="All Ratings" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ratings</SelectItem>
                  <SelectItem value="5">5 Stars</SelectItem>
                  <SelectItem value="4">4 Stars</SelectItem>
                  <SelectItem value="3">3 Stars</SelectItem>
                  <SelectItem value="2">2 Stars</SelectItem>
                  <SelectItem value="1">1 Star</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[140px]" data-testid="sort-select">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="highest">Highest Rated</SelectItem>
                  <SelectItem value="lowest">Lowest Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Reviews List with Rich Content */}
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2" data-testid="reviews-list">
              {googleReviews.length > 0 ? (
                googleReviews.map((review, index) => (
                  <Card key={review.review_id || index} className="hover:shadow-md transition-shadow border border-gray-200">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                            {review.reviewer_name?.[0]?.toUpperCase() || 'A'}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 text-lg">{review.reviewer_name}</p>
                            <p className="text-sm text-gray-500">
                              {new Date(review.create_time).toLocaleDateString('en-US', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex">
                            {renderStars(review.rating)}
                          </div>
                          {review.has_reply && (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Replied
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <p className="text-gray-700 text-base leading-relaxed">
                          {review.comment}
                        </p>
                      </div>

                      {/* Business Reply Section */}
                      {review.reply_comment ? (
                        <div className="mt-4 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-r">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                              <Building2 className="w-3 h-3 text-white" />
                            </div>
                            <p className="text-sm font-semibold text-blue-900">Business Response</p>
                            <span className="text-xs text-blue-600">
                              {new Date(review.reply_time || Date.now()).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-blue-800 leading-relaxed">{review.reply_comment}</p>
                        </div>
                      ) : (
                        <div className="mt-4 pt-4 border-t border-gray-100">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleReplyClick(review)}
                            data-testid={`reply-btn-${index}`}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Reply to Review
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="bg-gray-50 border-dashed">
                  <CardContent className="p-12 text-center">
                    <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Reviews Yet</h3>
                    <p className="text-gray-600 max-w-md mx-auto">
                      Reviews will appear here once customers start leaving feedback for your business on Google.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    ) : (
      /* Google Business Not Connected */
      <Card className="border-2 border-dashed border-gray-300">
        <CardContent className="p-12 text-center">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Star className="w-10 h-10 text-blue-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            Connect Your Google Business Profile
          </h3>
          <p className="text-gray-600 max-w-lg mx-auto mb-8">
            Link your Google Business account to monitor reviews, track ratings, respond to customer feedback, 
            and access powerful insights about your business performance.
          </p>
          <div className="space-y-4">
            <Button 
              onClick={initiateGoogleVerification}
              disabled={googleVerifying}
              size="lg"
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {googleVerifying ? (
                <>
                  <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Star className="w-5 h-5 mr-2" />
                  Connect Google Business
                </>
              )}
            </Button>
            <p className="text-xs text-gray-500">
              Safe and secure connection • Takes less than 2 minutes
            </p>
          </div>
        </CardContent>
      </Card>
    )}
  </div>
);

const BusinessInfoContent = ({ business, onEdit, onGoogleProfileEdit, googleProfile }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Business Information</h2>
        <p className="text-gray-600">Manage your Google Business Profile details</p>
      </div>
      {googleProfile && (
        <Button onClick={onGoogleProfileEdit} variant="outline">
          <Edit className="w-4 h-4 mr-2" />
          Edit Profile
        </Button>
      )}
    </div>

    {/* Google Business Profile Section */}
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-blue-600" />
              Google Business Profile
            </CardTitle>
            <CardDescription>
              Your business information from Google Business Profile
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {googleProfile ? (
            <div className="space-y-6">
              {/* Basic Info */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Business Name</Label>
                    <p className="text-base text-gray-900">{googleProfile.name || 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Category</Label>
                    <p className="text-base text-gray-900">{googleProfile.category || 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Phone</Label>
                    <p className="text-base text-gray-900">{googleProfile.phone || 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Website</Label>
                    <p className="text-base text-gray-900">{googleProfile.website || 'Not set'}</p>
                  </div>
                </div>
              </div>

              {/* Address */}
              {googleProfile.address && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Address</h4>
                  <p className="text-base text-gray-900">
                    {[
                      googleProfile.address.street,
                      googleProfile.address.city,
                      googleProfile.address.province,
                      googleProfile.address.postal_code
                    ].filter(Boolean).join(', ') || 'Not set'}
                  </p>
                </div>
              )}

              {/* Business Hours */}
              {googleProfile.hours && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Business Hours</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(googleProfile.hours).map(([day, hours]) => (
                      <div key={day} className="flex justify-between text-sm">
                        <span className="capitalize font-medium">{day}:</span>
                        <span className="text-gray-600">
                          {hours.closed ? 'Closed' : `${hours.open} - ${hours.close}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Service Areas */}
              {googleProfile.service_areas && googleProfile.service_areas.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Service Areas</h4>
                  <div className="flex flex-wrap gap-2">
                    {googleProfile.service_areas.map((area, index) => (
                      <Badge key={index} variant="secondary">{area}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Attributes */}
              {googleProfile.attributes && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Profile Attributes</h4>
                  <div className="space-y-3">
                    {googleProfile.attributes.accessibility && googleProfile.attributes.accessibility.length > 0 && (
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Accessibility</Label>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {googleProfile.attributes.accessibility.map((item, index) => (
                            <Badge key={index} variant="outline" className="bg-green-50 text-green-700">
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {googleProfile.attributes.payment_options && googleProfile.attributes.payment_options.length > 0 && (
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Payment Options</Label>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {googleProfile.attributes.payment_options.map((item, index) => (
                            <Badge key={index} variant="outline" className="bg-blue-50 text-blue-700">
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
        ) : (
          <div className="text-center py-8">
            <Star className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">Loading Google Business Profile data...</p>
            <p className="text-sm text-gray-500">Using Google Place ID: {business?.google_place_id}</p>
          </div>
        )}
      </CardContent>
    </Card>
  </div>
);

const SubscriptionContent = ({ subscription, payments, handleBuySubscription, getStatusBadge }) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900">Subscription Management</h2>
      <p className="text-gray-600">Manage your subscription and billing</p>
    </div>

    <Card>
      <CardHeader>
        <CardTitle>Current Plan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {subscription && subscription.has_subscription ? (
          <>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Status</span>
              {getStatusBadge && getStatusBadge(subscription.status)}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Plan Type</p>
                <p className="text-base text-gray-900 capitalize">{subscription.plan_type}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Amount</p>
                <p className="text-base text-gray-900">
                  {subscription.currency === 'CAD' ? '$' : '₹'}{subscription.amount}
                </p>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-blue-900">Expires On</p>
                <p className="text-sm font-semibold text-blue-900">
                  {new Date(subscription.expiry_date).toLocaleDateString()}
                </p>
              </div>
              <p className="text-xs text-blue-700">
                {subscription.days_remaining} days remaining
              </p>
            </div>

            <Button
              onClick={handleBuySubscription}
              className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {subscription.is_active ? "Renew Subscription" : "Buy Subscription"}
            </Button>
          </>
        ) : (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">No active subscription</p>
            <Button
              onClick={handleBuySubscription}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              Get Started - Buy Subscription
            </Button>
          </div>
        )}
      </CardContent>
    </Card>

    {payments.length > 0 && (
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {payments.map((payment, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {payment.currency === 'CAD' ? '$' : '₹'}{payment.amount}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(payment.completed_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  Completed
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )}
  </div>
);

const SupportContent = ({ onCreateTicket }) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-gray-900">Support Center</h2>
      <p className="text-gray-600">Get help when you need it</p>
    </div>

    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Create Support Ticket</CardTitle>
          <CardDescription>Submit a detailed support request</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            Can't find what you're looking for? Our support team is here to help.
          </p>
          <Button onClick={onCreateTicket}>
            <Mail className="w-4 h-4 mr-2" />
            Create Support Ticket
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-medium">Email Support</p>
                <p className="text-sm text-gray-600">support@revio.com</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-medium">Phone Support</p>
                <p className="text-sm text-gray-600">1-800-REVIO-HELP</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
);

const FAQsContent = () => {
  const [openQuestion, setOpenQuestion] = useState(null);

  const toggleQuestion = (index) => {
    setOpenQuestion(openQuestion === index ? null : index);
  };

  const faqs = [
    {
      category: "Getting Started",
      questions: [
        {
          question: "How do I connect my Google Business Profile?",
          answer: "Go to the 'Google Reviews' section in your dashboard. Click on 'Connect Google Business Profile' and follow the OAuth authentication process. Once connected, your business location will be verified and you can start managing reviews and profile information."
        },
        {
          question: "What is a Google Place ID and where do I find it?",
          answer: "A Google Place ID is a unique identifier for your business location on Google. You can find it using the Google Place ID Finder tool (link provided in Account Settings). It's required to fetch accurate business information and reviews from Google's database."
        },
        {
          question: "How do I generate my QR code for customer reviews?",
          answer: "Navigate to the 'QR Code' section in your dashboard. Your unique QR code will be automatically generated based on your business information. Customers can scan this code to directly access your review submission form."
        }
      ]
    },
    {
      category: "Google Reviews Management", 
      questions: [
        {
          question: "How does the AI review reply feature work?",
          answer: "Our AI analyzes each review's content and sentiment to generate professional, personalized responses. You can preview the suggested reply, edit it if needed, and then post it directly to Google. The AI considers your business type and the specific review context."
        },
        {
          question: "What are keyword tips and how do they help my business?",
          answer: "Keyword tips are AI-generated actionable suggestions based on frequently mentioned words in your reviews. Green keywords (positive) provide tips on how to maintain strengths, while red keywords (negative) offer solutions to address issues. Simply click on any keyword badge to see personalized recommendations."
        },
        {
          question: "Can I filter and search through my reviews?",
          answer: "Yes! Use the filter options to view reviews by rating (1-5 stars), sort by newest/oldest, or search for specific keywords. This helps you quickly identify trends and respond to important feedback."
        },
        {
          question: "How often are my Google reviews updated?",
          answer: "Reviews are automatically synced when you visit the Google Reviews section. You can also manually refresh using the 'Refresh Data' button to get the latest reviews and metrics from your Google Business Profile."
        }
      ]
    },
    {
      category: "Business Profile Management",
      questions: [
        {
          question: "Can I edit my Google Business Profile information?",
          answer: "Yes, go to 'Google Business Info' section and click 'Edit Profile'. You can update business hours, contact information, services, accessibility features, payment options, and more. Changes are reflected in your Google Business Profile."
        },
        {
          question: "How do I update my business registration details?",
          answer: "Visit 'Account Settings' and click 'Edit Registration Details'. You can modify your business name, category, contact information, address, and Google Place ID. Changes to the Google Place ID will automatically refresh your Google Business Profile data."
        },
        {
          question: "What happens if I change my Google Place ID?",
          answer: "When you update your Google Place ID in Account Settings, the system automatically fetches new Google Business Profile data and updates your reviews, ratings, and business information to match the new location."
        }
      ]
    },
    {
      category: "Customer Review Collection",
      questions: [
        {
          question: "How do customers leave reviews using my QR code?",
          answer: "Customers scan your QR code with their phone camera, which opens a review form. They select a 1-5 star rating, enter keywords about their experience, and submit. Our AI generates a natural-sounding review that gets posted to your Google Business Profile."
        },
        {
          question: "What if customers don't write detailed reviews?",
          answer: "That's the power of our AI system! Even with just a few keywords like 'good food, fast service', our AI creates a comprehensive, authentic-sounding review. This solves the common problem of customers leaving short, unhelpful reviews."
        },
        {
          question: "Can I customize the review collection process?",
          answer: "The review form is optimized for quick completion (under 10 seconds). The AI ensures all generated reviews sound natural and trustworthy. You can view and manage all collected reviews in your dashboard."
        }
      ]
    },
    {
      category: "Troubleshooting",
      questions: [
        {
          question: "Why can't I see my Google Business Profile data?",
          answer: "This usually means: 1) Your Google Place ID is incorrect - verify it using the Place ID Finder tool, 2) Your business isn't verified on Google, or 3) There's a temporary connection issue. Check your Google Place ID in Account Settings first."
        },
        {
          question: "My reviews aren't showing up. What should I do?",
          answer: "Try these steps: 1) Click 'Refresh Data' in the Google Reviews section, 2) Verify your Google Business Profile is properly connected, 3) Check that your Google Place ID is correct in Account Settings, 4) Wait a few minutes as Google's API may have delays."
        },
        {
          question: "How do I fix 'Business not verified' errors?",
          answer: "Go to Google Reviews section and complete the Google Business verification process. You'll need to authenticate with Google and confirm your business location. This is required to access review data and post responses."
        },
        {
          question: "The QR code isn't working for customers. Help!",
          answer: "Ensure: 1) Your business registration is complete, 2) Your Google Place ID is valid, 3) The QR code image is clear and not damaged, 4) Customers are using a phone with a working camera and internet connection. Try scanning it yourself first."
        }
      ]
    },
    {
      category: "Account & Billing",
      questions: [
        {
          question: "How do I upgrade my subscription?",
          answer: "Visit the 'Subscription' section in your dashboard. Choose from available plans and complete the payment process. Your new features will be activated immediately after successful payment."
        },
        {
          question: "Can I change my business information after registration?",
          answer: "Yes! Go to 'Account Settings' and click 'Edit Registration Details'. You can update all your business information including name, category, contact details, and Google Place ID at any time."
        },
        {
          question: "What if I need to transfer my account to a new owner?",
          answer: "Contact our support team through the Support section or create a support ticket. We'll guide you through the account transfer process and ensure all your business data is properly migrated."
        }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Frequently Asked Questions</h2>
        <p className="text-gray-600">Find quick answers to common questions about using your Google Review Management system</p>
      </div>

      <div className="space-y-6">
        {faqs.map((category, categoryIndex) => (
          <Card key={categoryIndex}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                {category.category}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {category.questions.map((faq, questionIndex) => {
                  const questionId = `${categoryIndex}-${questionIndex}`;
                  const isOpen = openQuestion === questionId;
                  
                  return (
                    <div key={questionIndex} className="border-b border-gray-100 pb-4 last:border-b-0">
                      <button
                        onClick={() => toggleQuestion(questionId)}
                        className="flex justify-between items-center w-full text-left py-2 hover:text-blue-600 transition-colors"
                        data-testid={`faq-question-${questionId}`}
                      >
                        <h3 className="font-medium text-gray-900 pr-4">{faq.question}</h3>
                        <div className={`transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </button>
                      {isOpen && (
                        <div className="mt-3 pb-2 text-gray-600 leading-relaxed" data-testid={`faq-answer-${questionId}`}>
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Still Need Help?</CardTitle>
          <CardDescription>Can't find the answer you're looking for?</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button 
              onClick={() => window.location.href = '#support'} 
              variant="outline"
              data-testid="contact-support-btn"
            >
              <Mail className="w-4 h-4 mr-2" />
              Contact Support
            </Button>
            <Button 
              onClick={() => window.location.href = 'https://docs.revio.com'} 
              variant="outline"
              data-testid="view-docs-btn"
            >
              <HelpCircle className="w-4 h-4 mr-2" />
              View Documentation
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const AccountSettingsContent = ({ business, onRegistrationEdit }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Account Settings</h2>
        <p className="text-gray-600">Manage your business registration information</p>
      </div>
      <Button onClick={onRegistrationEdit}>
        <Edit className="w-4 h-4 mr-2" />
        Edit Registration Details
      </Button>
    </div>

    {/* Business Registration Information */}
    <Card>
      <CardHeader>
        <CardTitle>Business Registration Details</CardTitle>
        <CardDescription>Complete business registration information</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Basic Business Info */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Basic Information</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-gray-500">Business Name</Label>
              <p className="text-base text-gray-900 font-medium">{business?.name || "Not provided"}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-500">Category</Label>
              <p className="text-base text-gray-900">{business?.category || "Not provided"}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-500">Business Email</Label>
              <p className="text-base text-gray-900">{business?.email || "Not provided"}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-500">Phone Number</Label>
              <p className="text-base text-gray-900">{business?.phone || "Not provided"}</p>
            </div>
          </div>
        </div>

        {/* Address */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Business Address</h4>
          <div>
            <Label className="text-sm font-medium text-gray-500">Full Address</Label>
            <p className="text-base text-gray-900">{business?.address || "Not provided"}</p>
          </div>
        </div>

        {/* Google Integration */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Google Integration</h4>
          <div className="space-y-3">
            <div>
              <Label className="text-sm font-medium text-gray-500">Google Place ID</Label>
              <p className="text-base text-gray-900 font-mono bg-gray-50 p-2 rounded border">
                {business?.google_place_id || "Not provided"}
              </p>
            </div>
            {business?.google_verified && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-sm text-green-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Google Business verified as: {business.google_location_name}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Account Information */}
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Account Information</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-gray-500">Owner Email</Label>
              <p className="text-base text-gray-900">{business?.owner_email || "Not provided"}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-500">Business ID</Label>
              <p className="text-base text-gray-900 font-mono bg-gray-50 p-2 rounded border text-xs">
                {business?.id || "Not available"}
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-500">Registration Date</Label>
              <p className="text-base text-gray-900">
                {business?.created_at ? new Date(business.created_at).toLocaleDateString() : "Not available"}
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-500">Last Updated</Label>
              <p className="text-base text-gray-900">
                {business?.updated_at ? new Date(business.updated_at).toLocaleDateString() : "Not available"}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

export default ProfileDashboard;
