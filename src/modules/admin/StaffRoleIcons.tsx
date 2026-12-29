import {
  Activity,
  Ban,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  Crown,
  Download,
  FileCheck2,
  FileText,
  Gavel,
  Gauge,
  Headphones,
  Landmark,
  Megaphone,
  MessageSquare,
  Power,
  Receipt,
  ScrollText,
  Shield,
  ShieldAlert,
  Truck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type { StaffPermissionsMap, StaffRoleId } from '../../services/store/staffRolesStore.ts';

export function StaffRoleIcon({
  roleId,
  className = 'w-4 h-4',
}: {
  roleId: StaffRoleId;
  className?: string;
}) {
  switch (roleId) {
    case 'operator_dispatch_tech':
      return <Headphones className={className} />;
    case 'partner_kyc':
      return <UserCheck className={className} />;
    case 'marketing_analytics':
      return <Megaphone className={className} />;
    case 'hr_manager':
      return <Users className={className} />;
    case 'director':
      return <Crown className={className} />;
    case 'finance_accounting':
      return <Landmark className={className} />;
    case 'moderation_safety':
      return <ShieldAlert className={className} />;
    case 'dispute_legal':
      return <Gavel className={className} />;
    case 'security_cyber':
      return <Shield className={className} />;
  }
}

export function StaffPermissionIcon({
  permKey,
  className = 'w-3.5 h-3.5',
}: {
  permKey: keyof StaffPermissionsMap;
  className?: string;
}) {
  switch (permKey) {
    case 'viewOverviewKpis':
      return <Gauge className={className} />;
    case 'viewLiveSupportChats':
      return <Headphones className={className} />;
    case 'replySupportChats':
      return <MessageSquare className={className} />;
    case 'dispatchCouriersWorkers':
      return <Truck className={className} />;
    case 'viewSystemTelemetryErrors':
      return <Activity className={className} />;
    case 'toggleMaintenanceMode':
      return <Power className={className} />;
    case 'viewUsersDirectory':
      return <Users className={className} />;
    case 'verifyKycDocuments':
      return <FileCheck2 className={className} />;
    case 'manageMarketsCompanies':
      return <Building2 className={className} />;
    case 'viewAnalyticsReports':
      return <BarChart3 className={className} />;
    case 'sendMarketingCampaigns':
      return <Megaphone className={className} />;
    case 'exportPdfReports':
      return <Download className={className} />;
    case 'viewFinanceTransfers':
      return <Landmark className={className} />;
    case 'reissueReceipts':
      return <Receipt className={className} />;
    case 'moderateJobsReviews':
      return <BriefcaseBusiness className={className} />;
    case 'applyUserSanctions':
      return <Ban className={className} />;
    case 'resolveDisputesArbitration':
      return <Gavel className={className} />;
    case 'manageStaffShiftsHr':
      return <Users className={className} />;
    case 'viewExecutiveSummary':
      return <ClipboardCheck className={className} />;
    case 'viewAuditLogs':
      return <ScrollText className={className} />;
    case 'manageCyberSecuritySoc':
      return <Shield className={className} />;
  }
}

export function StaffModuleIcon({
  moduleId,
  className = 'w-4 h-4',
}: {
  moduleId: string;
  className?: string;
}) {
  switch (moduleId) {
    case 'support_chats':
      return <Headphones className={className} />;
    case 'dispatch':
      return <Truck className={className} />;
    case 'telemetry':
      return <Wrench className={className} />;
    case 'kyc':
      return <UserCheck className={className} />;
    case 'partners':
      return <Building2 className={className} />;
    case 'analytics':
      return <BarChart3 className={className} />;
    case 'campaigns':
      return <Megaphone className={className} />;
    case 'finance':
      return <Landmark className={className} />;
    case 'moderation':
      return <ShieldAlert className={className} />;
    case 'disputes':
      return <Gavel className={className} />;
    case 'hr':
      return <Users className={className} />;
    case 'executive':
      return <Crown className={className} />;
    case 'security_soc':
      return <Shield className={className} />;
    default:
      return <FileText className={className} />;
  }
}
