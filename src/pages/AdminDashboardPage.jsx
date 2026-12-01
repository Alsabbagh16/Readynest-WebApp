import React, { useState, useEffect, useMemo } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, ShoppingCart, Briefcase, LogOut, ListChecks, Settings2, UserCircle, Menu, X, ChevronDown, ChevronRight, LayoutTemplate, Tag, CalendarDays, ShieldCheck, DollarSign, Mail, Package, Repeat2, Truck, LayoutDashboard, Newspaper, PanelLeftClose, PanelLeftOpen, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateJob } from "@/lib/storage/jobStorage";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import StartJobModal from "@/components/StartJobModal";

import AdminMyAccountTab from '@/components/AdminDashboard/AdminMyAccountTab';
import RegisteredAccountsTab from '@/components/AdminDashboard/RegisteredAccountsTab';
import RecentPurchasesTab from '@/components/AdminDashboard/RecentPurchasesTab';
import EmployeesTab from '@/components/AdminDashboard/EmployeesTab';
import RecentServicesTab from '@/components/AdminDashboard/RecentServicesTab';
import ManageServicesTab from '@/components/AdminDashboard/ManageServicesTab';
import CustomizeWebsiteTab from '@/components/AdminDashboard/CustomizeWebsiteTab';
import CouponsTab from '@/components/AdminDashboard/CouponsTab';
import JobsCalendarTab from '@/components/AdminDashboard/JobsCalendarTab'; 
import ServiceRatesTab from '@/components/AdminDashboard/ServiceRatesTab';
import ReportIssueTab from '@/components/AdminDashboard/ReportIssueTab';
import InventoryTab from '@/components/AdminDashboard/InventoryTab';
import SubscriptionManagementTab from '@/components/AdminDashboard/SubscriptionManagementTab';
import VehicleLogisticsTab from '@/components/AdminDashboard/VehicleLogisticsTab';
import DashboardOverviewTab from '@/components/AdminDashboard/DashboardOverviewTab';
import BlogManagementTab from '@/components/AdminDashboard/BlogManagementTab';
import ManageRolesPage from '@/pages/ManageRolesPage';
import AdminPurchaseDetailPage from '@/pages/AdminPurchaseDetailPage';
import AdminPurchaseAgreementPage from '@/pages/AdminPurchaseAgreementPage';
import AdminJobDetailPage from '@/pages/AdminJobDetailPage'; 
import AdminCreateJobPage from '@/pages/AdminCreateJobPage'; 
import { Link, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import AdminServiceDetailPage from '@/pages/AdminServiceDetailPage';
import AdminEmployeeProfilePage from '@/pages/AdminEmployeeProfilePage';
import AdminEmployeeFormPage from '@/pages/AdminEmployeeFormPage';
import AdminUserProfilePage from '@/pages/AdminUserProfilePage';
import AdminCreateServicePage from "@/pages/AdminCreateServicePage";
import AdminEditServicePage from "@/pages/AdminEditServicePage";
import AdminCreateAddonPage from "@/pages/AdminCreateAddonPage";
import ManageAddonsPage from "@/pages/ManageAddonsPage";
import JobsDayViewPage from '@/pages/JobsDayViewPage'; 
import AdminEquipmentDetailPage from '@/pages/AdminEquipmentDetailPage';

import { PermissionProvider, usePermissionContext } from '@/contexts/PermissionContext';
import PermissionGate from '@/components/PermissionGate';
import { useAdminTheme } from '@/contexts/AdminThemeContext';

function AdminThemeToggle({ collapsed }) {
  const { isDark, toggleTheme } = useAdminTheme();
  const Icon = isDark ? Sun : Moon;

  return (
    <Button
      type="button"
      variant="ghost"
      className={`mb-1 h-10 w-full justify-start px-3 text-gray-300 hover:bg-blue-500/15 hover:text-white focus-visible:ring-offset-gray-900 ${collapsed ? 'md:justify-center' : ''}`}
      onClick={toggleTheme}
      aria-label="Dark Mode"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <Icon aria-hidden="true" className={`mr-3 h-4 w-4 shrink-0 ${isDark ? 'text-sky-300' : ''} ${collapsed ? 'md:mr-0' : ''}`} />
      <span className={collapsed ? 'md:hidden' : ''}>Dark Mode</span>
    </Button>
  );
}

const PermissionDeniedPage = () => (
  <div className="flex flex-col items-center justify-center h-full p-6 bg-white rounded-lg shadow-sm border border-gray-100 m-4">
    <div className="bg-red-50 p-4 rounded-full mb-4">
      <LogOut className="h-8 w-8 text-red-500" />
    </div>
    <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
    <p className="text-gray-500 mb-6 text-center max-w-md">You do not have the required permissions to view this page. Please contact your administrator if you believe this is an error.</p>
    <Button asChild variant="outline">
      <Link to="/admin-dashboard">Return to Dashboard</Link>
    </Button>
  </div>
);

const adminTabGroups = [
  {
    id: 'workspace',
    label: 'Workspace',
    icon: UserCircle,
    tabIds: ['dashboard-overview', 'my-account', 'report-issue'],
  },
  {
    id: 'operations',
    label: 'Operations',
    icon: ListChecks,
    tabIds: ['jobs-calendar', 'jobs', 'purchases', 'subscription-management', 'vehicle-logistics', 'inventory'],
  },
  {
    id: 'people',
    label: 'People',
    icon: Users,
    tabIds: ['accounts', 'employees'],
  },
  {
    id: 'services',
    label: 'Services',
    icon: Package,
    tabIds: ['manage-services', 'service-rates', 'coupons'],
  },
  {
    id: 'administration',
    label: 'Administration',
    icon: Settings2,
    tabIds: ['customize-website', 'blog-management', 'manage-roles'],
  },
];

const AdminDashboardContent = () => {
  const { adminUser, adminProfile, adminLogout } = useAdminAuth();
  const { hasPerm, isSuperadmin, hasUiRoles } = usePermissionContext();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDesktopNavCollapsed, setIsDesktopNavCollapsed] = useState(() => localStorage.getItem('readynest-admin-nav-collapsed') === 'true');
  const { toast } = useToast();

  const [activeJobModal, setActiveJobModal] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    localStorage.setItem('readynest-admin-nav-collapsed', String(isDesktopNavCollapsed));
  }, [isDesktopNavCollapsed]);

  const allTabs = [
    { id: 'dashboard-overview', label: 'Dashboard Overview', icon: LayoutDashboard, path: '/admin-dashboard/dashboard-overview', component: <DashboardOverviewTab />, permission: 'tab.dashboard_overview.view' },
    { id: 'my-account', label: 'My Account', icon: UserCircle, path: '/admin-dashboard/my-account', component: <AdminMyAccountTab />, permission: null }, 
    { id: 'jobs-calendar', label: 'Jobs Calendar', icon: CalendarDays, path: '/admin-dashboard/jobs-calendar', component: <JobsCalendarTab />, permission: 'tab.jobs_list.view' },
    { id: 'jobs', label: 'Jobs List', icon: ListChecks, path: '/admin-dashboard/jobs', component: <RecentServicesTab />, permission: 'tab.jobs_list.view' },
    { id: 'purchases', label: 'Purchases', icon: ShoppingCart, path: '/admin-dashboard/purchases', component: <RecentPurchasesTab />, permission: 'tab.recent_purchases.view' },
    { id: 'subscription-management', label: 'Subscription Management', icon: Repeat2, path: '/admin-dashboard/subscription-management', component: <SubscriptionManagementTab />, permission: 'tab.subscription_management.view' },
    { id: 'vehicle-logistics', label: 'Vehicle Logistics', icon: Truck, path: '/admin-dashboard/vehicle-logistics', component: <VehicleLogisticsTab />, permission: 'tab.vehicle_logistics.view' },
    { id: 'accounts', label: 'Registered Accounts', icon: Users, path: '/admin-dashboard/accounts', component: <RegisteredAccountsTab />, permission: 'tab.registered_accounts.view' },
    { id: 'employees', label: 'Employees', icon: Briefcase, path: '/admin-dashboard/employees', component: <EmployeesTab />, permission: 'tab.employees.view' },
    { id: 'manage-services', label: 'Services & Products', icon: Settings2, path: '/admin-dashboard/manage-services', component: <ManageServicesTab />, permission: 'tab.services_products.view' },
    { id: 'service-rates', label: 'Service Rates', icon: DollarSign, path: '/admin-dashboard/service-rates', component: <ServiceRatesTab />, permission: 'tab.services_products.view' },
    { id: 'coupons', label: 'Coupons', icon: Tag, path: '/admin-dashboard/coupons', component: <CouponsTab />, permission: 'tab.coupons.view' },
    { id: 'inventory', label: 'Inventory', icon: Package, path: '/admin-dashboard/inventory', component: <InventoryTab />, permission: 'tab.inventory.view' },
    { id: 'report-issue', label: 'Report Issue', icon: Mail, path: '/admin-dashboard/report-issue', component: <ReportIssueTab />, permission: null },
    { id: 'customize-website', label: 'Customize Website', icon: LayoutTemplate, path: '/admin-dashboard/customize-website', component: <CustomizeWebsiteTab />, permission: 'tab.customize_website.view' },
    { id: 'blog-management', label: 'Blog Management', icon: Newspaper, path: '/admin-dashboard/blog-management', component: <BlogManagementTab />, permission: 'tab.blog_management.view' },
    { id: 'manage-roles', label: 'Manage Roles', icon: ShieldCheck, path: '/admin-dashboard/manage-roles', component: <ManageRolesPage />, permission: 'tab.manage_roles.view' },
  ];

  const [visibleTabs, setVisibleTabs] = useState([]);
  
  useEffect(() => {
    if (adminProfile) {
      const filteredTabs = allTabs.filter(tab => {
        // Always show these tabs for all users
        if (tab.id === 'my-account' || tab.id === 'report-issue') return true;
        
        // Handle manage-roles specifically
        if (tab.id === 'manage-roles') {
             if (isSuperadmin) return true;
             return hasUiRoles && hasPerm('tab.manage_roles.view');
        }

        if (tab.id === 'vehicle-logistics') {
             if (isSuperadmin) return true;
             if (hasUiRoles) return hasPerm('tab.vehicle_logistics.view');
             return adminProfile.role === 'admin';
        }
        
        // For superadmins, show all tabs
        if (isSuperadmin) return true;
        
        // For users with UI roles, check permissions
        if (hasUiRoles) return hasPerm(tab.permission);
        
        // Default fallback for other users
        return true; 
      });
      setVisibleTabs(filteredTabs);
    }
  }, [adminProfile, hasPerm, isSuperadmin, hasUiRoles]);

  const visibleTabGroups = useMemo(() => {
    const visibleTabsById = new Map(visibleTabs.map((tab) => [tab.id, tab]));

    return adminTabGroups
      .map((group) => ({
        ...group,
        tabs: group.tabIds.map((tabId) => visibleTabsById.get(tabId)).filter(Boolean),
      }))
      .filter((group) => group.tabs.length > 0);
  }, [visibleTabs]);

  const getCurrentTabId = () => {
    const pathSegments = location.pathname.split('/');
    const currentTabSlug = pathSegments[2];

    if (currentTabSlug === 'service' && pathSegments[3] && pathSegments[2] !== 'manage-services') return 'jobs'; 
    if (currentTabSlug === 'job' && pathSegments[3] && pathSegments[3] !== 'create') return 'jobs'; 
    if (currentTabSlug === 'job' && pathSegments[3] === 'create') return 'jobs'; 
    if (currentTabSlug === 'employee') return 'employees';
    if (currentTabSlug === 'user') return 'accounts';
    if (currentTabSlug === 'purchase' && pathSegments[3]) return 'purchases';
    if (currentTabSlug === 'jobs-calendar') return 'jobs-calendar';
    if (currentTabSlug === 'service-rates') return 'service-rates';
    if (currentTabSlug === 'manage-roles') return 'manage-roles';
    if (currentTabSlug === 'inventory') return 'inventory';
    
    const tabExists = visibleTabs.find(tab => tab.id === currentTabSlug);
    return tabExists ? currentTabSlug : (visibleTabs.length > 0 ? visibleTabs[0].id : '');
  };
  
  const [activeTabId, setActiveTabId] = useState(getCurrentTabId());
  const [expandedGroups, setExpandedGroups] = useState({});

  useEffect(() => {
     setActiveTabId(getCurrentTabId());
  }, [location.pathname, visibleTabs]);

  useEffect(() => {
    const activeGroup = visibleTabGroups.find((group) => group.tabs.some((tab) => tab.id === activeTabId));
    if (!activeGroup) return;

    setExpandedGroups((currentGroups) => (
      currentGroups[activeGroup.id]
        ? currentGroups
        : { ...currentGroups, [activeGroup.id]: true }
    ));
  }, [activeTabId, visibleTabGroups]);

  const toggleGroup = (groupId) => {
    setExpandedGroups((currentGroups) => ({
      ...currentGroups,
      [groupId]: !currentGroups[groupId],
    }));
  };

  const getPageTitle = () => {
    const pathSegments = location.pathname.split('/');
    if (pathSegments[2] === 'service' && pathSegments[3] && pathSegments[2] !== 'manage-services') return 'Service Details';
    if (pathSegments[2] === 'job' && pathSegments[3] === 'create') return 'Create New Job';
    if (pathSegments[2] === 'job' && pathSegments[3]) return 'Job Details';
    if (pathSegments[2] === 'jobs' && pathSegments[3] === 'day') return 'Daily Schedule'; 
    if (pathSegments[2] === 'employees' && pathSegments[3] === 'new') return 'Create Employee';
    if (pathSegments[2] === 'employee' && pathSegments[4] === 'edit') return 'Edit Employee';
    if (pathSegments[2] === 'employee' && pathSegments[3]) return 'Employee Profile';
    if (pathSegments[2] === 'user' && pathSegments[3]) return 'User Profile';
    if (pathSegments[2] === 'purchase' && pathSegments[4] === 'agreement') return 'Purchase Agreement';
    if (pathSegments[2] === 'purchase' && pathSegments[3]) return 'Purchase Details';
    if (pathSegments[2] === 'manage-services' && pathSegments[3] === 'create-service') return 'Create New Service';
    if (pathSegments[2] === 'manage-services' && pathSegments[3] === 'edit-service' && pathSegments[4]) return 'Edit Service';
    if (pathSegments[2] === 'manage-services' && pathSegments[3] === 'create-addon') return 'Create Add-on';
    if (pathSegments[2] === 'manage-services' && pathSegments[3] === 'manage-addons') return 'Manage Addons';
    if (pathSegments[2] === 'service-rates') return 'Service Rates';
    if (pathSegments[2] === 'manage-roles') return 'Role Management';
    if (pathSegments[2] === 'inventory' && pathSegments[3] === 'equipment') return 'Equipment Details';
    
    const currentActiveTabInfo = visibleTabs.find(tab => tab.id === activeTabId);
    return currentActiveTabInfo?.label || 'Admin Dashboard';
  };

  const handleStartJob = async (job) => {
    if (!job) return;
    try {
        const timestamp = new Date().toISOString();
        const startNote = `[${adminProfile?.full_name || 'Staff'}] started the job at ${format(new Date(), 'PPpp')}`;
        
        if (job.status !== 'In Progress') {
            await updateJob(job.job_ref_id, {
                status: 'In Progress',
                notes: job.notes ? `${job.notes}\n${startNote}` : startNote
            });
            toast({ title: "Job Started", description: "Job status updated to In Progress." });
        }
        
        setRefreshTrigger(prev => prev + 1);
        setActiveJobModal(job);
    } catch (error) {
        console.error("Error starting job:", error);
        toast({ title: "Error", description: "Failed to start job. Please try again.", variant: "destructive" });
    }
  };

  const handleJobComplete = async (durationString, uploadedCount = 0) => {
    if (!activeJobModal) return false;
    try {
        const timestamp = new Date().toISOString();
        const completionNote = `Job completed at ${format(new Date(), 'PPpp')}. Total duration: ${durationString}`;
        const previousNotes = activeJobModal.notes || '';

        await updateJob(activeJobModal.job_ref_id, {
            status: 'Completed',
            notes: `${previousNotes}\n${completionNote}`
        });

        toast({ title: "Job Completed!", description: `Duration: ${durationString}.${uploadedCount ? ` ${uploadedCount} file(s) uploaded successfully.` : ''}`, className: "bg-green-50 border-green-200 text-green-900" });
        setActiveJobModal(null);
        setRefreshTrigger(prev => prev + 1);
        return true;
    } catch (error) {
        console.error("Error completing job:", error);
        toast({ title: "Error", description: uploadedCount ? "Files uploaded successfully. Click Complete Job to retry finishing the job." : "Failed to complete job.", variant: "destructive" });
        return false;
    }
  };

  if (visibleTabs.length === 0 && adminProfile) {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-50 p-4 text-center">
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 max-w-md w-full">
              <h2 className="text-xl font-bold text-gray-900 mb-2">No Access Available</h2>
              <p className="text-gray-500 mb-6">No accessible tabs found for your role: <span className="font-semibold text-gray-900">{adminProfile?.role}</span>.</p>
              <Button onClick={adminLogout} className="w-full">Sign Out</Button>
            </div>
        </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-gray-900/80 backdrop-blur-sm md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-gray-900 text-white flex flex-col transition-transform duration-300 ease-in-out shadow-2xl
        md:relative md:translate-x-0 md:shadow-none ${isDesktopNavCollapsed ? 'md:w-20' : 'md:w-64'}
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className={`border-b border-gray-800 flex items-center justify-between ${isDesktopNavCollapsed ? 'p-6 md:flex-col md:gap-3 md:px-3 md:py-4' : 'p-6'}`}>
          <div className={`min-w-0 ${isDesktopNavCollapsed ? 'md:hidden' : ''}`}>
            <Link to="/" className={`text-xl font-bold text-white tracking-tight flex items-center gap-2 ${isDesktopNavCollapsed ? 'md:hidden' : ''}`}>
              <img src="/favicon.svg" alt="ReadyNest" className="h-9 w-9 shrink-0 object-contain" />
              <span className={isDesktopNavCollapsed ? 'md:hidden' : ''}>ReadyNest</span>
            </Link>
            <p className={`text-xs text-gray-400 mt-1.5 font-medium ml-1 ${isDesktopNavCollapsed ? 'md:hidden' : ''}`}>Admin Panel • {adminProfile?.role}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsDesktopNavCollapsed((collapsed) => !collapsed)}
            className="hidden rounded-md p-2 text-gray-400 transition-colors hover:bg-gray-800 hover:text-white md:block"
            aria-label={isDesktopNavCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            title={isDesktopNavCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          >
            {isDesktopNavCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
          <button 
            onClick={() => setIsMobileMenuOpen(false)} 
            className="md:hidden text-gray-400 hover:text-white p-1 hover:bg-gray-800 rounded-md transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <nav className={`scrollbar-hidden flex-1 space-y-2 overflow-x-hidden overflow-y-auto p-4 ${isDesktopNavCollapsed ? 'md:hidden' : ''}`}>
          {visibleTabGroups.map((group) => {
            const isExpanded = Boolean(expandedGroups[group.id]);
            const containsActiveTab = group.tabs.some((tab) => tab.id === activeTabId);

            return (
              <div key={group.id}>
                <button
                  type="button"
                  className={`flex h-10 w-full items-center rounded-lg px-3 text-sm font-semibold transition-colors ${
                    containsActiveTab
                      ? 'bg-gray-800 text-white'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isExpanded}
                >
                  <group.icon className={`mr-3 h-4 w-4 ${containsActiveTab ? 'text-primary' : 'text-gray-500'}`} />
                  <span className="flex-1 text-left">{group.label}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-1 space-y-1 border-l border-gray-800 pl-3 ml-5">
                        {group.tabs.map((tab) => {
                          const isActive = activeTabId === tab.id;
                          return (
                            <Link
                              key={tab.id}
                              to={tab.path}
                              className={`group flex min-h-9 w-full items-center rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                                isActive
                                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                              }`}
                              onClick={() => setIsMobileMenuOpen(false)}
                            >
                              <tab.icon className={`mr-3 h-4 w-4 shrink-0 ${isActive ? 'text-primary-foreground' : 'text-gray-500 group-hover:text-white'}`} />
                              <span className="min-w-0 flex-1 truncate text-left">{tab.label}</span>
                              {isActive && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />}
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {isDesktopNavCollapsed && (
          <nav className="scrollbar-hidden hidden flex-1 flex-col items-center gap-2 overflow-x-hidden overflow-y-auto px-3 py-4 md:flex" aria-label="Collapsed admin navigation">
            {visibleTabs.map((tab) => {
              const isActive = activeTabId === tab.id;
              return (
                <Link
                  key={tab.id}
                  to={tab.path}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                  aria-label={tab.label}
                  title={tab.label}
                >
                  <tab.icon className="h-5 w-5" />
                </Link>
              );
            })}
          </nav>
        )}

        <div className={`border-t border-gray-800 bg-gray-900/50 ${isDesktopNavCollapsed ? 'p-4 md:p-3' : 'p-4'}`}>
           <div className={`flex items-center gap-3 mb-4 px-2 ${isDesktopNavCollapsed ? 'md:justify-center md:px-0' : ''}`}>
              <div className="h-9 w-9 rounded-full bg-gray-800 flex items-center justify-center border border-gray-700">
                <span className="text-sm font-semibold text-gray-300">
                  {adminUser?.email?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className={`flex-1 min-h-[40px] min-w-0 ${isDesktopNavCollapsed ? 'md:hidden' : ''}`}>
                <p className="text-sm font-medium text-white truncate">Administrator</p>
                <p className="text-xs text-gray-500 truncate">{adminUser?.email}</p>
              </div>
           </div>
           <AdminThemeToggle collapsed={isDesktopNavCollapsed} />
           <Button
              variant='ghost'
              className={`w-full justify-start text-red-400 hover:bg-red-500/10 hover:text-red-300 h-10 px-3 ${isDesktopNavCollapsed ? 'md:justify-center' : ''}`}
              onClick={adminLogout}
              aria-label="Sign Out"
              title={isDesktopNavCollapsed ? 'Sign Out' : undefined}
            >
              <LogOut className={`mr-3 h-4 w-4 ${isDesktopNavCollapsed ? 'md:mr-0' : ''}`} />
              <span className={isDesktopNavCollapsed ? 'md:hidden' : ''}>Sign Out</span>
            </Button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto overflow-x-hidden bg-gray-100">
      
         <header className="bg-white shadow-sm border-b border-gray-200 p-4 md:px-6 md:py-4 flex items-center justify-between flex-shrink-0 z-40 sticky top-0">
            <div className="flex items-center flex-1 min-w-0">
                <button 
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="mr-3 text-gray-500 hover:text-gray-900 focus:outline-none md:hidden p-2 rounded-md hover:bg-gray-100 active:bg-gray-200 transition-colors -ml-2"
                >
                    <Menu className="h-6 w-6" />
                </button>
                <h1 className="text-lg md:text-xl font-bold text-gray-900 truncate tracking-tight">
                    {getPageTitle()}
                </h1>
            </div>
         </header>
         
         <main className="flex-1 p-4 md:p-6 relative scroll-smooth">
            <motion.div
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.3 }}
             className={activeTabId === 'subscription-management' ? 'mx-auto w-full max-w-[1440px]' : 'max-w-7xl mx-auto'}
            >
              <Routes>
                  {visibleTabs.map(tab => {
                     const Gate = ({ children }) => (
                        <PermissionGate permission={tab.permission} fallback={<PermissionDeniedPage />} showAccessDenied={false}>
                            {children}
                        </PermissionGate>
                     );

                     const Component = tab.id === 'jobs-calendar' || tab.id === 'jobs' 
                        ? React.cloneElement(tab.component, { onStartJob: handleStartJob, refreshTrigger: refreshTrigger }) 
                        : tab.component;

                     return (
                        <Route key={tab.id} path={tab.id} element={
                           tab.id === 'my-account' ? (
                               <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                   {Component}
                               </div>
                           ) : (
                               <Gate>
                                 <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                     {Component}
                                 </div>
                               </Gate>
                           )
                        }/>
                     );
                  })}
                  
                  <Route path="service/:id" element={
                     <PermissionGate permission="products.create" fallback={<PermissionDeniedPage />}>
                        <AdminServiceDetailPage />
                     </PermissionGate>
                  }/> 
                  <Route path="employee/:id" element={
                     <PermissionGate permission="tab.employees.view" fallback={<PermissionDeniedPage />}>
                        <AdminEmployeeProfilePage />
                     </PermissionGate>
                  } />
                  <Route path="employees/new" element={
                     <PermissionGate permission="employees.create" fallback={<PermissionDeniedPage />}>
                        <AdminEmployeeFormPage mode="create" />
                     </PermissionGate>
                  } />
                  <Route path="employee/:id/edit" element={
                     <PermissionGate permission="employees.create" fallback={<PermissionDeniedPage />}>
                        <AdminEmployeeFormPage mode="edit" />
                     </PermissionGate>
                  } />
                  
                  <Route path="user/:id" element={
                     <PermissionGate permission="accounts.update_delete" fallback={<PermissionDeniedPage />}>
                        <AdminUserProfilePage />
                     </PermissionGate>
                  } />
                  
                  <Route path="purchase/:purchaseRefId" element={
                     <PermissionGate permission="tab.recent_purchases.view" fallback={<PermissionDeniedPage />}>
                        <AdminPurchaseDetailPage />
                     </PermissionGate>
                  } />
                  <Route path="purchase/:purchaseRefId/agreement" element={
                     <PermissionGate permission="tab.recent_purchases.view" fallback={<PermissionDeniedPage />}>
                        <AdminPurchaseAgreementPage />
                     </PermissionGate>
                  } />
                  
                  <Route path="job/create" element={
                     <PermissionGate permission="jobs.create" fallback={<PermissionDeniedPage />}>
                        <AdminCreateJobPage />
                     </PermissionGate>
                  } />
                  <Route path="job/:jobRefId" element={
                     <PermissionGate permission="jobs.edit" fallback={<PermissionDeniedPage />}>
                        <AdminJobDetailPage />
                     </PermissionGate>
                  } />
                  <Route path="jobs/day/:date" element={<JobsDayViewPage />} /> 

                  <Route path="manage-services/create-service" element={
                     <PermissionGate permission="products.create" fallback={<PermissionDeniedPage />}>
                        <AdminCreateServicePage />
                     </PermissionGate>
                  } />
                  <Route path="manage-services/edit-service/:productId" element={
                     <PermissionGate permission="products.create" fallback={<PermissionDeniedPage />}>
                        <AdminEditServicePage />
                     </PermissionGate>
                  } />
                  <Route path="manage-services/create-addon" element={
                     <PermissionGate permission="addons_templates.create" fallback={<PermissionDeniedPage />}>
                        <AdminCreateAddonPage />
                     </PermissionGate>
                  } />
                  <Route path="manage-services/manage-addons" element={
                     <PermissionGate permission="addons_templates.create" fallback={<PermissionDeniedPage />}>
                        <ManageAddonsPage />
                     </PermissionGate>
                  } />

                  <Route path="inventory/equipment/:equipmentCode" element={
                    <PermissionGate permission="tab.inventory.view" fallback={<PermissionDeniedPage />}>
                      <AdminEquipmentDetailPage />
                    </PermissionGate>
                  } />
                  
                   <Route path="manage-roles" element={
                       <PermissionGate permission="tab.manage_roles.view" fallback={<PermissionDeniedPage />}>
                            <ManageRolesPage />
                       </PermissionGate>
                   } />

                   <Route index element={<Navigate to={visibleTabs.length > 0 ? visibleTabs[0].path : '/admin-panel'} replace />} />
                   <Route path="*" element={<Navigate to={visibleTabs.length > 0 ? visibleTabs[0].path : '/admin-panel'} replace />} />
              </Routes>
            </motion.div>
         </main>
      </div>

      {activeJobModal && (
        <StartJobModal 
            isOpen={!!activeJobModal}
            onClose={() => setActiveJobModal(null)}
            onComplete={handleJobComplete}
            job={activeJobModal}
        />
      )}
    </div>
  );
};

const AdminDashboardPage = () => {
  return (
    <PermissionProvider>
      <AdminDashboardContent />
    </PermissionProvider>
  );
};

export default AdminDashboardPage;
