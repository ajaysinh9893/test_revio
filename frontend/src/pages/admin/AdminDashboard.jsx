import { useEffect, useState } from "react";
import React from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Building2,
  Calendar,
  Package,
  MessageSquare,
  HelpCircle,
  Tag,
  Users,
  Settings,
  LogOut,
  Shield,
  Search,
  Plus,
  Edit,
  Trash2,
  QrCode,
  Radio,
  RotateCcw,
  Power,
  PowerOff,
  RefreshCw,
  History,
  ChevronDown,
  ChevronUp,
  BarChart3
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = () => {
  const [activeSection, setActiveSection] = useState("business-directory");
  const [businesses, setBusinesses] = useState([]);
  const [tagPairs, setTagPairs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Dialog states
  const [showEditBusinessDialog, setShowEditBusinessDialog] = useState(false);
  const [showCreateTagDialog, setShowCreateTagDialog] = useState(false);
  const [showEditProfileDialog, setShowEditProfileDialog] = useState(false);
  const [showBusinessDetailDialog, setShowBusinessDetailDialog] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [selectedTagPair, setSelectedTagPair] = useState(null);
  const [expandedBusinessId, setExpandedBusinessId] = useState(null);
  const [businessTags, setBusinessTags] = useState([]);
  
  // Form data
  const [businessForm, setBusinessForm] = useState({
    name: "",
    category: "",
    email: "",
    phone: "",
    address: ""
  });
  
  const [tagForm, setTagForm] = useState({
    qr_id: "",
    nfc_id: "",
    notes: ""
  });
  
  const [profileForm, setProfileForm] = useState({
    email: "admin@test.com",
    name: "",
    role: "Super Admin"
  });

  const navigate = useNavigate();

  const sidebarSections = [
    { id: "business-directory", label: "Business Directory", icon: Building2 },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "schedule", label: "Schedule", icon: Calendar },
    { id: "inventory", label: "Inventory", icon: Package },
    { id: "support", label: "Support", icon: MessageSquare },
    { id: "faqs", label: "FAQs", icon: HelpCircle },
  ];

  const accountItems = [
    { id: "profile", label: "Account Info", icon: Settings },
    { id: "logout", label: "Logout", icon: LogOut },
  ];

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (!token) {
      navigate("/admin/login");
      return;
    }
    fetchData();
  }, [activeSection]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("admin_token");
      
      if (activeSection === "business-directory") {
        const bizRes = await axios.get(`${API}/admin/businesses?limit=100`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setBusinesses(bizRes.data.businesses || []);
      }
      
      if (activeSection === "inventory") {
        const tagsRes = await axios.get(`${API}/admin/tag-pairs/list?limit=100`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTagPairs(tagsRes.data.pairs || []);
      }
      
    } catch (error) {
      console.error(error);
      if (error.response?.status === 401) {
        navigate("/admin/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSectionClick = (sectionId) => {
    if (sectionId === "logout") {
      handleLogout();
      return;
    }
    setActiveSection(sectionId);
    setSearchQuery("");
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("admin_token");
      await axios.post(`${API}/admin/logout`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("admin_token");
      navigate("/admin/login");
    }
  };

  const handleEditBusiness = (business) => {
    setSelectedBusiness(business);
    setBusinessForm({
      name: business.name || "",
      category: business.category || "",
      email: business.email || "",
      phone: business.phone || "",
      address: business.address || ""
    });
    setShowEditBusinessDialog(true);
  };

  const handleBusinessClick = async (business) => {
    if (expandedBusinessId === business.id) {
      setExpandedBusinessId(null);
      setBusinessTags([]);
      return;
    }

    try {
      const token = localStorage.getItem("admin_token");
      
      // Fetch business tags
      const tagsRes = await axios.get(`${API}/admin/tag-pairs/list?business_id=${business.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBusinessTags(tagsRes.data.pairs || []);
      setExpandedBusinessId(business.id);
      
    } catch (error) {
      console.error(error);
      toast.error("Failed to load business details");
    }
  };

  const handleToggleBusinessStatus = async (business) => {
    try {
      const token = localStorage.getItem("admin_token");
      const newStatus = business.status === "active" ? "inactive" : "active";
      
      await axios.put(`${API}/admin/business/${business.id}/status`, {
        status: newStatus
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(`Business ${newStatus === "active" ? "activated" : "deactivated"} successfully`);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update business status");
    }
  };

  const handleSaveBusinessEdit = async () => {
    try {
      const token = localStorage.getItem("admin_token");
      await axios.put(`${API}/business/${selectedBusiness.id}`, businessForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Business updated successfully");
      setShowEditBusinessDialog(false);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update business");
    }
  };

  const handleCreateTag = async () => {
    try {
      const token = localStorage.getItem("admin_token");
      await axios.post(`${API}/admin/tag-pairs/create`, tagForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Tag pair created successfully");
      setShowCreateTagDialog(false);
      setTagForm({ qr_id: "", nfc_id: "", notes: "" });
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.detail || "Failed to create tag pair");
    }
  };

  const handleTagAction = async (action, pairId) => {
    try {
      const token = localStorage.getItem("admin_token");
      
      if (action === "reset") {
        if (!confirm(`Reset tag pair ${pairId} to unassigned state?`)) return;
        await axios.post(`${API}/admin/tag-pairs/reset/${pairId}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Tag pair reset successfully");
      } else if (action === "activate") {
        await axios.post(`${API}/admin/tag-pairs/activate/${pairId}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Tag pair activated");
      } else if (action === "deactivate") {
        await axios.post(`${API}/admin/tag-pairs/deactivate/${pairId}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Tag pair deactivated");
      } else if (action === "delete") {
        if (!confirm(`Delete tag pair ${pairId}? This cannot be undone.`)) return;
        await axios.delete(`${API}/admin/tag-pairs/delete/${pairId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Tag pair deleted");
      }
      
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.detail || `Failed to ${action} tag pair`);
    }
  };

  const renderMainContent = () => {
    const filteredBusinesses = businesses.filter(business =>
      searchQuery === "" || 
      business.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      business.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      business.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredTagPairs = tagPairs.filter(pair =>
      searchQuery === "" ||
      pair.pair_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.qr_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.nfc_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.business_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    switch (activeSection) {
      case "business-directory":
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Business Directory</h2>
                <p className="text-gray-600">Manage all registered businesses</p>
              </div>
              <Button data-testid="add-business-btn">
                <Plus className="w-4 h-4 mr-2" />
                Add Business
              </Button>
            </div>

            <Card>
              <CardContent className="p-6">
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search businesses..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      data-testid="business-search"
                    />
                  </div>
                </div>

                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p>Loading businesses...</p>
                  </div>
                ) : filteredBusinesses.length === 0 ? (
                  <div className="text-center py-8">
                    <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No businesses found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="text-left py-3 px-4 font-semibold">Business Name</th>
                          <th className="text-left py-3 px-4 font-semibold">Category</th>
                          <th className="text-left py-3 px-4 font-semibold">Contact</th>
                          <th className="text-left py-3 px-4 font-semibold">Status</th>
                          <th className="text-right py-3 px-4 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredBusinesses.map((business) => (
                          <React.Fragment key={business.id}>
                            {/* Main Business Row */}
                            <tr 
                              className="hover:bg-blue-50 cursor-pointer transition-colors"
                              onClick={() => handleBusinessClick(business)}
                            >
                              <td className="py-4 px-4">
                                <div className="flex items-center">
                                  <div className="flex-1">
                                    <p className="font-medium">{business.name}</p>
                                    <p className="text-sm text-gray-500">{business.address}</p>
                                  </div>
                                  <div className="ml-2">
                                    {expandedBusinessId === business.id ? (
                                      <ChevronUp className="w-4 h-4 text-gray-400" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-gray-400" />
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4">{business.category}</td>
                              <td className="py-4 px-4">
                                <div>
                                  <p className="text-sm">{business.email}</p>
                                  <p className="text-sm text-gray-500">{business.phone}</p>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <Badge className={
                                  business.status === "active" ? "bg-blue-100 text-blue-800 border-blue-200" :
                                  business.subscription_status === "expired" ? "bg-gray-100 text-gray-600 border-gray-200" :
                                  "bg-gray-100 text-gray-600 border-gray-200"
                                }>
                                  {business.status || business.subscription_status || "Free"}
                                </Badge>
                              </td>
                              <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    size="sm"
                                    variant={business.status === "active" ? "outline" : "default"}
                                    onClick={() => handleToggleBusinessStatus(business)}
                                    className={
                                      business.status === "active" 
                                        ? "text-blue-600 hover:text-blue-700 border-blue-200 hover:bg-blue-50" 
                                        : "bg-blue-600 hover:bg-blue-700 text-white"
                                    }
                                    data-testid={`toggle-business-${business.id}`}
                                  >
                                    {business.status === "active" ? (
                                      <>
                                        <PowerOff className="w-4 h-4 mr-1" />
                                        Deactivate
                                      </>
                                    ) : (
                                      <>
                                        <Power className="w-4 h-4 mr-1" />
                                        Activate
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleEditBusiness(business)}
                                    className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                                    data-testid={`edit-business-${business.id}`}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>

                            {/* Expanded Details Row */}
                            {expandedBusinessId === business.id && (
                              <tr className="bg-gray-50">
                                <td colSpan="5" className="px-4 py-6">
                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    {/* Business Details */}
                                    <Card>
                                      <CardHeader>
                                        <CardTitle className="text-lg">Business Details</CardTitle>
                                      </CardHeader>
                                      <CardContent className="space-y-3">
                                        <div className="grid grid-cols-2 gap-4">
                                          <div>
                                            <Label className="text-sm font-medium text-gray-500">Registration Date</Label>
                                            <p className="text-sm">
                                              {business.created_at ? 
                                                new Date(business.created_at).toLocaleDateString() : 
                                                "N/A"
                                              }
                                            </p>
                                          </div>
                                          <div>
                                            <Label className="text-sm font-medium text-gray-500">Last Active</Label>
                                            <p className="text-sm">
                                              {business.last_login ? 
                                                new Date(business.last_login).toLocaleDateString() : 
                                                "N/A"
                                              }
                                            </p>
                                          </div>
                                          <div>
                                            <Label className="text-sm font-medium text-gray-500">Subscription</Label>
                                            <div className="flex items-center gap-2">
                                              <Badge variant="outline">
                                                {business.subscription_status || "Free"}
                                              </Badge>
                                              {business.subscription_status === "active" && (
                                                <span className="text-xs text-green-600">
                                                  Valid until {business.subscription_end ? 
                                                    new Date(business.subscription_end).toLocaleDateString() : 
                                                    "N/A"
                                                  }
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                          <div>
                                            <Label className="text-sm font-medium text-gray-500">Total Reviews</Label>
                                            <p className="text-sm">{business.total_reviews || 0}</p>
                                          </div>
                                        </div>
                                        
                                        <div className="pt-3 border-t">
                                          <Label className="text-sm font-medium text-gray-500">Full Address</Label>
                                          <p className="text-sm">{business.address || "No address provided"}</p>
                                        </div>
                                        
                                        {business.website && (
                                          <div>
                                            <Label className="text-sm font-medium text-gray-500">Website</Label>
                                            <p className="text-sm">
                                              <a 
                                                href={business.website} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-blue-600 hover:underline"
                                              >
                                                {business.website}
                                              </a>
                                            </p>
                                          </div>
                                        )}
                                      </CardContent>
                                    </Card>

                                    {/* Assigned Tags */}
                                    <Card>
                                      <CardHeader>
                                        <CardTitle className="text-lg">Assigned Tags</CardTitle>
                                      </CardHeader>
                                      <CardContent>
                                        {businessTags.length === 0 ? (
                                          <div className="text-center py-8">
                                            <Tag className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                                            <p className="text-sm text-gray-500">No tags assigned</p>
                                            <Button 
                                              size="sm" 
                                              variant="outline" 
                                              className="mt-2"
                                              onClick={() => {
                                                setActiveSection("inventory");
                                                setExpandedBusinessId(null);
                                              }}
                                            >
                                              Assign Tags
                                            </Button>
                                          </div>
                                        ) : (
                                          <div className="space-y-3">
                                            {businessTags.map((tag) => (
                                              <div 
                                                key={tag.pair_id} 
                                                className="flex items-center justify-between p-3 border rounded-lg"
                                              >
                                                <div className="flex-1">
                                                  <p className="font-mono text-sm font-medium">{tag.pair_id}</p>
                                                  <div className="flex items-center gap-4 mt-1">
                                                    <span className="text-xs text-gray-500 flex items-center gap-1">
                                                      <QrCode className="w-3 h-3" />
                                                      {tag.qr_id}
                                                    </span>
                                                    <span className="text-xs text-gray-500 flex items-center gap-1">
                                                      <Radio className="w-3 h-3" />
                                                      {tag.nfc_id}
                                                    </span>
                                                  </div>
                                                  {tag.assigned_at && (
                                                    <p className="text-xs text-gray-400 mt-1">
                                                      Assigned: {new Date(tag.assigned_at).toLocaleDateString()}
                                                    </p>
                                                  )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                  <Badge className={
                                                    tag.status === "active" ? "bg-blue-100 text-blue-800 border-blue-200" :
                                                    tag.status === "assigned" ? "bg-blue-50 text-blue-700 border-blue-200" :
                                                    "bg-gray-100 text-gray-600 border-gray-200"
                                                  }>
                                                    {tag.status}
                                                  </Badge>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </CardContent>
                                    </Card>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case "analytics":
        return <Analytics />;

      case "schedule":
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Schedule Management</h2>
              <p className="text-gray-600">Manage appointments and schedules</p>
            </div>
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Schedule Coming Soon</h3>
                  <p className="text-gray-500">Appointment scheduling features will be available here.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case "inventory":
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Tag Inventory</h2>
                <p className="text-gray-600">Manage QR codes and NFC tags</p>
              </div>
              <Button onClick={() => setShowCreateTagDialog(true)} data-testid="create-tag-btn">
                <Plus className="w-4 h-4 mr-2" />
                Create Tag Pair
              </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6 text-center">
                  <Package className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{tagPairs.length}</p>
                  <p className="text-sm text-gray-500">Total Pairs</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Tag className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{tagPairs.filter(p => p.status === "unassigned").length}</p>
                  <p className="text-sm text-gray-500">Unassigned</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Tag className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{tagPairs.filter(p => p.status === "active").length}</p>
                  <p className="text-sm text-gray-500">Active</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Tag className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{tagPairs.filter(p => p.status === "inactive").length}</p>
                  <p className="text-sm text-gray-500">Inactive</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="p-6">
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search by Pair ID, QR, NFC, or Business..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      data-testid="tag-search"
                    />
                  </div>
                </div>

                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p>Loading tag pairs...</p>
                  </div>
                ) : filteredTagPairs.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No tag pairs found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="text-left py-3 px-4 font-semibold">Pair ID</th>
                          <th className="text-left py-3 px-4 font-semibold">QR Code</th>
                          <th className="text-left py-3 px-4 font-semibold">NFC Tag</th>
                          <th className="text-left py-3 px-4 font-semibold">Business</th>
                          <th className="text-left py-3 px-4 font-semibold">Status</th>
                          <th className="text-right py-3 px-4 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredTagPairs.map((pair) => (
                          <tr key={pair.pair_id} className="hover:bg-gray-50">
                            <td className="py-4 px-4">
                              <span className="font-mono text-sm font-medium">{pair.pair_id}</span>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <QrCode className="w-4 h-4 text-gray-400" />
                                <span className="font-mono text-sm">{pair.qr_id}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <Radio className="w-4 h-4 text-gray-400" />
                                <span className="font-mono text-sm">{pair.nfc_id}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <span className="text-sm">{pair.business_name || "-"}</span>
                            </td>
                            <td className="py-4 px-4">
                              <Badge className={
                                pair.status === "active" ? "bg-blue-100 text-blue-800 border-blue-200" :
                                pair.status === "assigned" ? "bg-blue-50 text-blue-700 border-blue-200" :
                                pair.status === "inactive" ? "bg-gray-100 text-gray-600 border-gray-200" :
                                "bg-gray-50 text-gray-500 border-gray-200"
                              }>
                                {pair.status}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center justify-end gap-1">
                                {(pair.status === "assigned" || pair.status === "active" || pair.status === "inactive") && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleTagAction("reset", pair.pair_id)}
                                    title="Reset"
                                    data-testid={`reset-${pair.pair_id}`}
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </Button>
                                )}
                                
                                {(pair.status === "assigned" || pair.status === "inactive") && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleTagAction("activate", pair.pair_id)}
                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    title="Activate"
                                    data-testid={`activate-${pair.pair_id}`}
                                  >
                                    <Power className="w-4 h-4" />
                                  </Button>
                                )}
                                
                                {pair.status === "active" && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleTagAction("deactivate", pair.pair_id)}
                                    className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                    title="Deactivate"
                                    data-testid={`deactivate-${pair.pair_id}`}
                                  >
                                    <PowerOff className="w-4 h-4" />
                                  </Button>
                                )}
                                
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleTagAction("delete", pair.pair_id)}
                                  className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                                  title="Delete"
                                  data-testid={`delete-${pair.pair_id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case "support":
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Support Center</h2>
              <p className="text-gray-600">Manage customer support and tickets</p>
            </div>
            <Card>
              <CardContent className="p-6">
                <div className="text-center py-12">
                  <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Support System</h3>
                  <p className="text-gray-500">Customer support features will be integrated here.</p>
                  <Button variant="outline" className="mt-4" onClick={() => window.location.href = "/admin/tickets"}>
                    Go to Support Tickets
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case "faqs":
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">FAQs Management</h2>
                <p className="text-gray-600">Manage frequently asked questions</p>
              </div>
              <Button data-testid="add-faq-btn">
                <Plus className="w-4 h-4 mr-2" />
                Add FAQ
              </Button>
            </div>
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-medium">How do I create tag pairs?</h3>
                        <p className="text-sm text-gray-500 mt-1">Navigate to Inventory → Create Tag Pair button</p>
                      </div>
                      <Button size="sm" variant="ghost">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-medium">How to assign tags to businesses?</h3>
                        <p className="text-sm text-gray-500 mt-1">Select a tag pair and click the assign action</p>
                      </div>
                      <Button size="sm" variant="ghost">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-medium">What happens when I reset a tag?</h3>
                        <p className="text-sm text-gray-500 mt-1">The tag pair returns to unassigned status and removes business linkage</p>
                      </div>
                      <Button size="sm" variant="ghost">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case "profile":
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Account Information</h2>
              <p className="text-gray-600">Manage your admin account settings</p>
            </div>
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4 max-w-md">
                  <div>
                    <Label>Admin Email</Label>
                    <Input value={profileForm.email} disabled className="bg-gray-50" />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <Input 
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                      placeholder="Enter full name"
                      data-testid="profile-name"
                    />
                  </div>
                  <div>
                    <Label>Role</Label>
                    <Input value={profileForm.role} disabled className="bg-gray-50" />
                  </div>
                  <Button className="mt-4" data-testid="save-profile-btn">
                    Save Changes
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return <div>Select a section from the sidebar</div>;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50" data-testid="admin-dashboard">
      {/* Left Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Revio Admin</h1>
              <p className="text-xs text-gray-500">Management Console</p>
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
                        ? "text-red-600 hover:text-red-700 hover:bg-red-50"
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

      {/* Edit Business Dialog */}
      <Dialog open={showEditBusinessDialog} onOpenChange={setShowEditBusinessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Business</DialogTitle>
            <DialogDescription>Update business information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Business Name</Label>
              <Input
                value={businessForm.name}
                onChange={(e) => setBusinessForm({...businessForm, name: e.target.value})}
                data-testid="edit-business-name"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                value={businessForm.category}
                onChange={(e) => setBusinessForm({...businessForm, category: e.target.value})}
                data-testid="edit-business-category"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                value={businessForm.email}
                onChange={(e) => setBusinessForm({...businessForm, email: e.target.value})}
                data-testid="edit-business-email"
              />
            </div>
            <div>
              <Label>Phone</Label>
              <Input
                value={businessForm.phone}
                onChange={(e) => setBusinessForm({...businessForm, phone: e.target.value})}
                data-testid="edit-business-phone"
              />
            </div>
            <div>
              <Label>Address</Label>
              <Textarea
                value={businessForm.address}
                onChange={(e) => setBusinessForm({...businessForm, address: e.target.value})}
                data-testid="edit-business-address"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditBusinessDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveBusinessEdit} data-testid="save-business-edit">
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Tag Dialog */}
      <Dialog open={showCreateTagDialog} onOpenChange={setShowCreateTagDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Tag Pair</DialogTitle>
            <DialogDescription>Create a new QR code and NFC tag pair</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>QR Code ID</Label>
              <div className="relative">
                <QrCode className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="e.g., QR-A1B2C3"
                  value={tagForm.qr_id}
                  onChange={(e) => setTagForm({...tagForm, qr_id: e.target.value})}
                  className="pl-10"
                  data-testid="create-qr-id"
                />
              </div>
            </div>
            <div>
              <Label>NFC Tag ID</Label>
              <div className="relative">
                <Radio className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="e.g., NFC-X1Y2Z3"
                  value={tagForm.nfc_id}
                  onChange={(e) => setTagForm({...tagForm, nfc_id: e.target.value})}
                  className="pl-10"
                  data-testid="create-nfc-id"
                />
              </div>
            </div>
            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                placeholder="Additional information..."
                value={tagForm.notes}
                onChange={(e) => setTagForm({...tagForm, notes: e.target.value})}
                data-testid="create-tag-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateTagDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateTag} data-testid="save-create-tag">
              Create Tag Pair
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Generic Card Components for Analytics
const AnalyticsCard = ({ children }) => (
  <div className="p-4 rounded-lg border border-gray-300 bg-white shadow-sm">{children}</div>
);

const AnalyticsCardHeader = ({ children }) => (
  <div className="mb-2 border-b border-gray-200 pb-2">{children}</div>
);

const AnalyticsCardTitle = ({ children }) => (
  <h2 className="text-lg font-semibold text-gray-800">{children}</h2>
);

// Generic StatCard Component
const StatCard = ({ title, value, change, changeType, icon: Icon }) => (
  <div className="p-4 rounded-lg border border-gray-300 bg-white shadow-sm flex items-center gap-4">
    {Icon && <Icon className="w-6 h-6 text-gray-600" />}
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-xl font-bold text-gray-800">{value}</p>
      <p
        className={`text-sm font-medium ${
          changeType === "positive"
            ? "text-green-600"
            : changeType === "negative"
            ? "text-red-600"
            : "text-gray-500"
        }`}
      >
        {change}
      </p>
    </div>
  </div>
);

// Analytics Component
const Analytics = () => {
  const topBusinesses = [
    { name: "Tech Solutions Inc", score: 95, reviews: 234 },
    { name: "E-Commerce Hub", score: 92, reviews: 189 },
    { name: "Digital Marketing Pro", score: 88, reviews: 156 },
    { name: "Local Restaurant", score: 85, reviews: 143 },
  ];

  const moduleUsage = [
    { module: "Reviews Management", usage: 98, businesses: 120 },
    { module: "Inventory Tracking", usage: 85, businesses: 98 },
    { module: "Scheduling", usage: 78, businesses: 102 },
    { module: "Analytics Dashboard", usage: 72, businesses: 68 },
  ];

  const regionalDistribution = [
    { region: "North India", businesses: 58, revenue: "₹11,500" },
    { region: "South India", businesses: 48, revenue: "₹9,550" },
    { region: "West India", businesses: 36, revenue: "₹7,150" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800">System Analytics</h1>
        <p className="text-gray-500 mt-1">Monitor platform-wide metrics and business activity</p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Reviews" value="15,842" change="+234 this week" changeType="positive" />
        <StatCard title="Active Users" value="1,284" change="+18% growth" changeType="positive" />
        <StatCard title="Inventory Updates" value="3,456" change="Last 30 days" changeType="neutral" />
        <StatCard title="Platform Engagement" value="87%" change="+5% from last month" changeType="positive" />
      </div>

      {/* Top Performing Businesses */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AnalyticsCard>
          <AnalyticsCardHeader>
            <AnalyticsCardTitle>Top Performing Businesses</AnalyticsCardTitle>
          </AnalyticsCardHeader>
          <div className="space-y-4">
            {topBusinesses.map((b) => (
              <div key={b.name} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-800">{b.name}</span>
                  <span className="text-gray-500">{b.reviews} reviews</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${b.score}%` }} />
                  </div>
                  <span className="text-sm font-semibold text-gray-800 w-12 text-right">{b.score}%</span>
                </div>
              </div>
            ))}
          </div>
        </AnalyticsCard>

        {/* Module Usage */}
        <AnalyticsCard>
          <AnalyticsCardHeader>
            <AnalyticsCardTitle>Module Usage Statistics</AnalyticsCardTitle>
          </AnalyticsCardHeader>
          <div className="space-y-4">
            {moduleUsage.map((m) => (
              <div key={m.module} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-800">{m.module}</span>
                  <span className="text-gray-500">{m.businesses} businesses</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{ width: `${m.usage}%` }} />
                  </div>
                  <span className="text-sm font-semibold text-gray-800 w-12 text-right">{m.usage}%</span>
                </div>
              </div>
            ))}
          </div>
        </AnalyticsCard>
      </div>

      {/* Regional Distribution */}
      <AnalyticsCard>
        <AnalyticsCardHeader>
          <AnalyticsCardTitle>Regional Distribution</AnalyticsCardTitle>
        </AnalyticsCardHeader>
        <div className="grid gap-6 md:grid-cols-3">
          {regionalDistribution.map((r) => (
            <div key={r.region} className="p-4 rounded-lg border border-gray-300 bg-white">
              <h3 className="font-semibold text-gray-800 mb-3">{r.region}</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Businesses</span>
                  <span className="font-medium text-gray-800">{r.businesses}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Revenue</span>
                  <span className="font-medium text-gray-800">{r.revenue}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </AnalyticsCard>
    </div>
  );
};

export default AdminDashboard;
