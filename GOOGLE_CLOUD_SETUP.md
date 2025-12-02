# Google Cloud Setup Guide for VeriFlow Zendesk App

## 🔐 **Required Setup for Google Meet Integration**

This guide walks you through setting up your own Google Cloud project to enable Google Meet integration in the VeriFlow Zendesk app.

## 📋 **Prerequisites**

- Google account with admin access
- Zendesk instance where you'll install the app
- Basic understanding of Google Cloud Console

## 🚀 **Step-by-Step Setup**

### **Step 1: Create Google Cloud Project**

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **"Select a project"** → **"New Project"**
3. Enter project details:
   - **Project name**: `VeriFlow-Zendesk-Integration`
   - **Organization**: Your organization (optional)
   - **Location**: Your preferred region
4. Click **"Create"**

### **Step 2: Enable Required APIs**

1. In your new project, go to **"APIs & Services"** → **"Library"**
2. Search for and enable these APIs:
   - **Google Calendar API**
   - **Google Meet API** (optional, for advanced features)
3. Click **"Enable"** for each API

### **Step 3: Create OAuth 2.0 Credentials**

1. Go to **"APIs & Services"** → **"Credentials"**
2. Click **"Create Credentials"** → **"OAuth 2.0 Client IDs"**
3. If prompted, configure the OAuth consent screen:
   - **User Type**: External
   - **App name**: `VeriFlow Identity Verification`
   - **User support email**: Your support email
   - **Developer contact information**: Your email
   - **Scopes**: Add these scopes:
     - `https://www.googleapis.com/auth/calendar`
     - `https://www.googleapis.com/auth/calendar.events`
4. Click **"Save and Continue"** through the remaining steps

### **Step 4: Configure OAuth Client ID**

1. Back in **"Credentials"**, click **"Create Credentials"** → **"OAuth 2.0 Client IDs"**
2. Select **"Web application"** as application type
3. Enter details:
   - **Name**: `VeriFlow Zendesk Integration`
   - **Authorized JavaScript origins**: 
     - `https://your-zendesk-domain.zendesk.com`
     - `https://your-zendesk-domain.zendesk.com/`
   - **Authorized redirect URIs**:
     - `https://your-zendesk-domain.zendesk.com/oauth2callback`
     - `https://your-zendesk-domain.zendesk.com/`
4. Click **"Create"**
5. **Copy the Client ID** - you'll need this for the app configuration

### **Step 5: Configure App in Zendesk**

1. In Zendesk, go to **Admin** → **Apps** → **Manage**
2. Find **"VeriFlow Identity Verification"** and click **"Configure"**
3. Enter your **Google Client ID** from Step 4
4. Set **Google Auth Mode** to **"Full Access (OAuth Required)"**
5. Click **"Save"**

## 🔒 **Security Best Practices**

### **OAuth Consent Screen**
- Use your organization's branding
- Clearly describe what the app does
- Include your privacy policy URL
- Set appropriate scopes (minimum required)

### **Credentials Management**
- Store Client ID securely
- Don't share credentials between organizations
- Rotate credentials annually
- Monitor API usage

### **Domain Restrictions**
- Only authorize your specific Zendesk domain
- Don't use wildcards in production
- Verify domain ownership

## 🧪 **Testing Your Setup**

### **1. Test OAuth Flow**
1. Install the app in a test ticket
2. Click **"Start Verification"**
3. Verify Google OAuth popup appears
4. Complete authentication flow
5. Check that meetings are created successfully

### **2. Verify Calendar Integration**
1. Check your Google Calendar for new events
2. Verify Meet links are generated
3. Test joining a meeting
4. Confirm event details are correct

## 🐛 **Troubleshooting**

### **Common Issues**

**"Invalid Client ID" Error**
- Verify Client ID is copied correctly
- Check that the app is configured with the right credentials
- Ensure OAuth consent screen is configured

**"Redirect URI Mismatch" Error**
- Verify authorized redirect URIs include your Zendesk domain
- Check for trailing slashes and exact domain matching
- Ensure HTTPS is used in production

**"API Not Enabled" Error**
- Verify Google Calendar API is enabled
- Check that APIs are enabled in the correct project
- Ensure you're using the right Google Cloud project

**"OAuth Consent Screen Not Configured"**
- Complete the OAuth consent screen setup
- Add required scopes for calendar access
- Verify app information is complete

### **Debug Steps**
1. Check browser console for OAuth errors
2. Verify Google Cloud project settings
3. Test OAuth flow in incognito mode
4. Check Zendesk app configuration
5. Verify domain authorization

## 📞 **Getting Help**

### **Self-Service Resources**
- [Google Cloud Console Help](https://cloud.google.com/docs)
- [Google OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Zendesk App Framework Documentation](https://developer.zendesk.com/apps/docs/developer-guide)

### **Support Contacts**
- **Google Cloud Support**: [cloud.google.com/support](https://cloud.google.com/support)
- **Zendesk Support**: [support.zendesk.com](https://support.zendesk.com)
- **VeriFlow Support**: Contact your VeriFlow representative

## 🔄 **Maintenance**

### **Regular Tasks**
- Monitor API usage and quotas
- Review OAuth consent screen settings
- Update app configuration as needed
- Rotate credentials annually

### **Updates**
- Keep Google Cloud project updated
- Monitor for API deprecations
- Update OAuth scopes as needed
- Review security settings regularly

## ✅ **Setup Checklist**

- [ ] Google Cloud project created
- [ ] Required APIs enabled
- [ ] OAuth consent screen configured
- [ ] OAuth 2.0 Client ID created
- [ ] App configured in Zendesk
- [ ] OAuth flow tested successfully
- [ ] Calendar integration verified
- [ ] Security settings reviewed

---

**Need Help?** If you encounter issues during setup, refer to the troubleshooting section above or contact your VeriFlow representative for assistance.
