# VeriFlow Zendesk Integration

[![Version](https://img.shields.io/badge/version-1.0.1-blue.svg)](https://github.com/FelixMichaels/veriflow-zendesk-app)
[![Zendesk Framework](https://img.shields.io/badge/Zendesk%20Framework-2.0-green.svg)](https://developer.zendesk.com/documentation/apps/)

A native Zendesk app for identity verification workflows. This app integrates seamlessly with Zendesk Support to provide secure identity verification for password resets, account recovery, and other sensitive operations.

## 🎯 Features

- **Native Zendesk Styling**: Seamlessly blends with Zendesk's design system
- **Identity Verification**: Complete workflow for ID verification via video calls
- **Google Meet Integration**: Schedule and manage video verification meetings
- **Verification Checklist**: Standardized checklist for ID verification
- **Dark Mode Support**: Automatically adapts to Zendesk's theme
- **Ticket Integration**: Pulls requester information from Zendesk tickets
- **Internal Notes**: Automatically documents verification status in tickets

## 📋 Requirements

- Zendesk Support account with admin access
- VeriFlow API endpoint (or demo mode)
- Google OAuth 2.0 Client ID (for Google Meet integration)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/FelixMichaels/veriflow-zendesk-app.git
cd veriflow-zendesk-app
```

### 2. Configure the App

Edit `manifest.json` to set your app parameters, or configure them in Zendesk Admin Center after installation.

### 3. Package the App

```bash
./deploy.sh
```

This creates a `veriflow-zendesk-app-v1.0.1.zip` file ready for installation.

### 4. Install in Zendesk

1. Go to **Admin Center** → **Apps and integrations** → **Zendesk Support apps**
2. Click **"Upload private app"**
3. Select the generated `.zip` file
4. Configure app settings:
   - **VeriFlow API URL**: Your VeriFlow API endpoint (or `https://demo.veriflow.com` for demo)
   - **Google Client ID**: Your Google OAuth 2.0 Client ID
5. Install the app in your Zendesk instance

## 📖 Documentation

- **[Integration Guide](INTEGRATION_GUIDE.md)** - Complete setup and configuration guide
- **[Distribution Guide](DISTRIBUTION_GUIDE.md)** - How to distribute the app
- **[Google Cloud Setup](GOOGLE_CLOUD_SETUP.md)** - Setting up Google OAuth
- **[Google Meet Integration](DEPLOY_MEET_NEW.md)** - Google Meet setup guide

## 🏗️ Project Structure

```
veriflow-zendesk-app/
├── manifest.json          # Zendesk app configuration
├── assets/
│   ├── iframe.html       # Main app interface
│   ├── app.js            # App logic and ZAF integration
│   ├── app.css           # Native Zendesk styling
│   └── logo*.png         # App icons
├── translations/         # Localization files
│   └── en.json
├── deploy.sh             # Deployment script
└── README.md             # This file
```

## 🔧 Development

### Local Testing

1. Use Zendesk's [ZCLI](https://developer.zendesk.com/documentation/apps/getting-started/using-zcli/) for local development:
   ```bash
   zcli apps:server
   ```

2. Or use the static HTML file for testing (requires API server running)

### Making Changes

1. Edit files in `assets/` directory
2. Test locally using ZCLI
3. Run `./deploy.sh` to package
4. Upload new zip to Zendesk

## 🎨 Features

### Native Zendesk Integration
- Matches Zendesk's color palette and typography
- Seamless visual integration with other Zendesk apps
- Follows Zendesk's spacing and layout guidelines

### Theme Support
- Automatically detects Zendesk's light/dark theme
- Smooth theme transitions
- Manual theme toggle for testing

### Verification Workflow
- Create verification sessions from tickets
- Schedule video meetings (Google Meet, Zoom, Teams)
- Complete verification checklist
- Document verification status in ticket notes

## 📦 Distribution

See [DISTRIBUTION_GUIDE.md](DISTRIBUTION_GUIDE.md) for information on:
- Packaging the app
- Distributing to other Zendesk instances
- Version management
- Update procedures

## 🤝 Contributing

This is part of the VeriFlow platform. For contributions:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

[Add your license here]

## 🔗 Related Projects

- **[VeriFlow Platform](https://github.com/FelixMichaels/veriflow)** - Main VeriFlow platform
- Future integrations: ServiceNow, Jira, Freshdesk

## 🆘 Support

For issues and questions:
- Check the [Integration Guide](INTEGRATION_GUIDE.md)
- Review [Google Cloud Setup](GOOGLE_CLOUD_SETUP.md) for OAuth issues
- Open an issue on GitHub

---

**Version**: 1.0.1  
**Zendesk Framework**: 2.0  
**Maintained by**: Felix Michvels (felix@quackforce.com)
