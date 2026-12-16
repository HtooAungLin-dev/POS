import React, { useState } from "react";
import {
  Box,
  Paper,
  Tabs,
  Tab,
  Typography,
  useTheme,
} from "@mui/material";
import { Person, Business, People, Lock } from "@mui/icons-material";
import TabPanel from "../components/Profile/TabPanel";
import ProfileTab from "../components/Profile/ProfileTab";
import BusinessTab from "../components/Profile/BusinessTab";
import StaffTab from "../components/Profile/StaffTab";
import SecurityTab from "../components/Profile/SecurityTab";
import DeleteConfirmDialog from "../components/Customers/DeleteConfirmDialog";
import { useVendors, useAuthUser, useGetAllStaff } from "../hooks/useSWR";
import { accounts, vendors } from "../services/api";
import CustomSnackbar from "../components/CustomSnackbar";

function Profile() {
  const [currentTab, setCurrentTab] = useState(0);
  const [staffToDelete, setStaffToDelete] = useState(null);
  const {
    data: userProfile,
    isLoading: userLoading,
    mutate: userRefresh,
  } = useAuthUser();
  const {
    data: vendorDetails,
    isLoading: vendorLoading,
    mutate: vendorRefresh,
  } = useVendors();
  const {
    data: staffMembers,
    isLoading: staffLoading,
    mutate: staffRefresh,
  } = useGetAllStaff();
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const loading = userLoading || vendorLoading || staffLoading;
  const theme = useTheme();

  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
  };

  const handleUpdateProfile = async (profileData) => {
    try {
      await accounts.updateMe(profileData);
      showSnackbar("Profile updated successfully");
      userRefresh();
    } catch {
      showSnackbar("Error updating profile", "error");
    }
  };

  const handleUpdateVendor = async (vendorData) => {
    try {
      const formVendordata = new FormData();
      for (const key in vendorData) {
        if (vendorData[key] !== undefined && vendorData[key] !== null) {
          formVendordata.append(key, vendorData[key]);
        }
      }
      await vendors.update(vendorData?.id, formVendordata);
      showSnackbar("Business details updated successfully");
      vendorRefresh();
    } catch {
      showSnackbar("Error updating business details", "error");
    }
  };

  const handlePasswordChange = async (passwordData) => {
    try {
      await accounts.changePassword(passwordData);
      showSnackbar("Password changed successfully");
    } catch {
      showSnackbar("Error changing password", "error");
    }
  };

  const handleCreateStaff = async (staffData) => {
    try {
      await accounts.createStaff(staffData);
      staffRefresh();
      showSnackbar("Staff member created successfully");
    } catch {
      showSnackbar("Error creating staff member", "error");
    }
  };

  const handleUpdateStaff = async (staffId, staffData) => {
    try {
      await accounts.updateStaff(staffId, staffData);
      staffRefresh();
      showSnackbar("Staff member updated successfully");
    } catch {
      showSnackbar("Error updating staff member", "error");
    }
  };

  const onActivateStaff = async (staffId) => {
    try {
      await accounts.reactivateStaff(staffId);
      staffRefresh();
      showSnackbar("Staff member activated successfully");
    } catch {
      showSnackbar("Error activating staff member", "error");
    }
  };

  const handleDeleteStaff = (staffId) => {
    setStaffToDelete(staffId);
  };

  const handleConfirmDeleteStaff = async () => {
    if (!staffToDelete) return;
    try {
      await accounts.deleteStaff(staffToDelete);
      staffRefresh();
      showSnackbar("Staff member deactivated successfully");
    } catch {
      showSnackbar("Error deactivating staff member", "error");
    } finally {
      setStaffToDelete(null);
    }
  };

  const canManageVendor =
    userProfile?.role === "owner" || userProfile?.role === "admin";
  const canManageStaff = ["owner", "admin", "manager"].includes(
    userProfile?.role
  );

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
        }}
      >
        <Typography variant="h6" color="text.secondary">
          Loading your settings...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Store & Account Settings
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your profile, Myanmar retail business info, staff roles, and security
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 2.5,
          overflow: "hidden",
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{
            borderBottom: `1px solid ${theme.palette.divider}`,
            "& .MuiTab-root": {
              minHeight: 68,
              textTransform: "none",
              fontSize: "0.95rem",
              fontWeight: 600,
            },
          }}
        >
          <Tab
            icon={<Person sx={{ mb: 0.5 }} />}
            label="Profile"
            sx={{ flexDirection: "column" }}
          />
          <Tab
            icon={<Business sx={{ mb: 0.5 }} />}
            label="Business"
            disabled={!canManageVendor}
            sx={{ flexDirection: "column" }}
          />
          <Tab
            icon={<People sx={{ mb: 0.5 }} />}
            label="Staff"
            disabled={!canManageStaff}
            sx={{ flexDirection: "column" }}
          />
          <Tab
            icon={<Lock sx={{ mb: 0.5 }} />}
            label="Security"
            sx={{ flexDirection: "column" }}
          />
        </Tabs>

        <TabPanel value={currentTab} index={0}>
          <ProfileTab
            userProfile={userProfile}
            onUpdate={handleUpdateProfile}
            loading={loading}
          />
        </TabPanel>

        <TabPanel value={currentTab} index={1}>
          <BusinessTab
            vendorDetails={vendorDetails}
            onUpdate={handleUpdateVendor}
            canManageVendor={canManageVendor}
            loading={loading}
          />
        </TabPanel>

        <TabPanel value={currentTab} index={2}>
          {!staffLoading && (
            <StaffTab
              userProfile={userProfile}
              staffMembers={staffMembers}
              canManageStaff={canManageStaff}
              onCreateStaff={handleCreateStaff}
              onUpdateStaff={handleUpdateStaff}
              onDeleteStaff={handleDeleteStaff}
              onActivateStaff={onActivateStaff}
              loading={loading}
            />
          )}
        </TabPanel>

        <TabPanel value={currentTab} index={3}>
          <SecurityTab
            onPasswordChange={handlePasswordChange}
            loading={loading}
          />
        </TabPanel>
      </Paper>

      <DeleteConfirmDialog
        open={Boolean(staffToDelete)}
        onClose={() => setStaffToDelete(null)}
        onConfirm={handleConfirmDeleteStaff}
        title="Deactivate Staff Member"
        message="Are you sure you want to deactivate this staff member?"
      />

      <CustomSnackbar
        open={snackbar.open}
        severity={snackbar.severity}
        message={snackbar.message}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      />
    </Box>
  );
}

export default Profile;
