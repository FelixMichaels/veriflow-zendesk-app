# VeriFlow Zendesk App Integration Guide

This guide explains how to integrate the Zendesk app with your existing VeriFlow backend.

## 🔌 Backend Requirements

## 🎥 Google Meet Integration

The app supports two modes for Google Meet integration:

### Quick Start Mode (Default)
- **No setup required** - Uses enhanced calendar URLs
- **Creates real Google Meet rooms** via calendar events
- **Immediate functionality** - Works out of the box
- **Best for**: Most organizations, quick deployment

### Full Access Mode (Optional)
- **Requires Google Cloud setup** - Your own OAuth credentials
- **Direct API access** - Full control over meetings
- **Enhanced features** - Custom settings, recurring meetings
- **Best for**: Enterprise use, compliance requirements

### Google Cloud Setup (Full Access Mode Only)

**Step 1: Create OAuth 2.0 Client**
```bash
1. Go to Google Cloud Console
2. Create new project: "veriflow-zendesk-app"
3. Go to "APIs & Services" → "Credentials"
4. Click "Create Credentials" → "OAuth 2.0 Client ID"
5. Application type: "Web application"
6. Name: "VeriFlow Zendesk Integration"
7. Authorized redirect URIs: 
   - https://your-zendesk-domain.zendesk.com (for production)
   - http://localhost:* (for testing)
```

**Step 2: Enable Required APIs**
```bash
1. Go to "APIs & Services" → "Library"
2. Enable:
   - Google Calendar API
   - Google Meet API (if you want direct Meet API access)
```

**Step 3: Configure App Settings**
```bash
1. In Zendesk, go to Admin → Apps → Manage
2. Find "VeriFlow Identity Verification"
3. Click "Configure"
4. Set "Google Auth Mode" to "Full Access"
5. Enter your Google Client ID
6. Save configuration
```

### Multi-Organization Distribution

**For Quick Start Mode:**
- No additional setup required
- Works immediately for all clients
- Uses shared calendar URL generation

**For Full Access Mode:**
- Each client must set up their own Google Cloud project
- Each client configures their own OAuth credentials
- Maximum security and control for each organization

Your VeriFlow backend needs to support the following API endpoints for the Zendesk integration to work:

### Required Endpoints

1. **Check Verification Status**
   ```
   GET /api/verification?search={email}&limit=1
   ```
   - Searches for existing verification sessions by requester email
   - Returns verification session data if found

2. **Create Verification Session**
   ```
   POST /api/verification
   ```
   - Creates a new verification session
   - Accepts session data with ticket information

3. **Schedule/Start Meeting**
   ```
   POST /api/verification/:id/schedule-meeting
   ```
   - Creates or starts a meeting for a verification session
   - Supports both instant and scheduled meetings

4. **Cancel Meeting**
   ```
   DELETE /api/verification/:id/meeting
   ```
   - Cancels an existing meeting

## 📋 Data Structure Requirements

### Verification Session Creation
```json
{
  "employeeName": "John Doe",
  "employeeEmail": "john@example.com",
  "ticket": {
    "title": "Identity verification requested from Zendesk ticket #12345",
    "description": "Verification initiated by support agent from Zendesk ticket 12345",
    "source": "zendesk",
    "priority": "medium"
  },
  "requestedBy": {
    "method": "zendesk",
    "ticketId": "12345",
    "agentId": "agent123"
  }
}
```

### Meeting Data
```json
{
  "platform": "zoom",
  "type": "instant" // or "scheduled"
}
```

## 🚀 Integration Steps

### 1. Update CORS Settings

Add Zendesk domains to your CORS configuration in `server/src/index.ts`:

```typescript
// Add this to your CORS configuration
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://your-zendesk-instance.zendesk.com', // Add your Zendesk domain
    /\.zendesk\.com$/ // Allow all Zendesk subdomains
  ],
  credentials: true
}));
```

### 2. Verify API Endpoints

Ensure your backend has the required endpoints. Check these files:

- `server/src/routes/verification.ts` - Should have all required endpoints
- `server/src/middleware/rateLimiter.ts` - May need adjustments for Zendesk requests

### 3. Test API Integration

Test the endpoints with your Zendesk app:

```bash
# Test verification status check
curl "http://localhost:8000/api/verification?search=test@example.com&limit=1"

# Test session creation
curl -X POST "http://localhost:8000/api/verification" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeName": "Test User",
    "employeeEmail": "test@example.com",
    "ticket": {
      "title": "Test verification",
      "source": "zendesk"
    }
  }'
```

## �� Configuration

### App Settings

The app requires the following settings to be configured in Zendesk:

1. **VeriFlow API URL** (Required)
   - **Development**: `http://localhost:8000` (when testing locally)
   - **Production**: Your VeriFlow backend URL (e.g., `https://api.veriflow.com`)
   - **Demo Mode**: Uses placeholder URL (no actual API calls)

2. **VeriFlow API Key** (Optional)
   - For authenticated API access
   - Leave empty if no authentication is required

3. **Google Meet Integration** (Optional)
   - **Quick Start**: No additional configuration needed
   - **Full Access**: Requires Google OAuth 2.0 Client ID
   - **Default**: Quick Start mode (recommended for most users)

### When to Use Localhost

- **Local Development**: Use `http://localhost:8000` when testing with your local VeriFlow backend
- **Production**: Use your actual production API URL
- **Demo Mode**: No localhost needed - app works entirely with mock data
- **Zendesk Testing**: Use production URL even when testing in Zendesk

### Environment Variables

Add these to your `.env` file:

```bash
# CORS settings for Zendesk
CORS_ORIGIN=https://your-zendesk-instance.zendesk.com

# Optional: API key for Zendesk integration
ZENDESK_API_KEY=your-secret-key
```

### Rate Limiting

Consider adjusting rate limits for Zendesk requests in `server/src/middleware/rateLimiter.ts`:

```typescript
// Add Zendesk-specific rate limiting
export const zendeskRateLimiter = async (req: Request, res: Response, next: NextFunction) => {
  // More lenient rate limiting for Zendesk requests
  const rateLimiter = new RateLimiterMemory({
    points: 100, // Higher limit for Zendesk
    duration: 900, // 15 minutes
  });
  
  // ... rate limiting logic
};
```

## 🧪 Testing the Integration

### 1. Start Your VeriFlow Backend

```bash
cd ../server
npm run dev
```

### 2. Test Zendesk App Locally

1. Open the Zendesk app in a browser
2. Check browser console for any errors
3. Test API calls to your backend
4. Verify data flow between Zendesk and VeriFlow

### 3. Test with Real Zendesk

1. Upload the packaged app to Zendesk
2. Configure app settings with your backend URL
3. Test with a real support ticket
4. Verify verification session creation and management

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check browser console for CORS policy violations
   - Verify CORS configuration includes Zendesk domains
   - Test with Postman to isolate CORS vs API issues

2. **API Endpoint Not Found**
   - Verify endpoint paths match exactly
   - Check server logs for routing errors
   - Ensure all required routes are registered

3. **Authentication Issues**
   - Check if API key is required
   - Verify Authorization header format
   - Test endpoints without authentication first

4. **Data Format Mismatch**
   - Compare expected vs actual request/response formats
   - Check field names and types
   - Verify required fields are present

### Debug Mode

Enable debug logging in your VeriFlow backend:

```typescript
// In server/src/index.ts
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, {
    body: req.body,
    headers: req.headers,
    query: req.query
  });
  next();
});
```

## 🔒 Security Considerations

1. **API Key Management**
   - Use environment variables for sensitive data
   - Rotate API keys regularly
   - Limit API key permissions

2. **CORS Configuration**
   - Only allow necessary Zendesk domains
   - Avoid using wildcards in production
   - Monitor CORS policy violations

3. **Rate Limiting**
   - Implement appropriate rate limits for Zendesk
   - Monitor for abuse or unusual patterns
   - Log rate limit violations

4. **Data Validation**
   - Validate all incoming data from Zendesk
   - Sanitize user inputs
   - Implement proper error handling

## 📚 Next Steps

1. **Deploy to Production**
   - Update CORS settings for production Zendesk instance
   - Configure production API endpoints
   - Test thoroughly before going live

2. **Monitor and Maintain**
   - Set up logging and monitoring
   - Track API usage and performance
   - Monitor for errors and issues

3. **Enhance Features**
   - Add more verification options
   - Implement advanced meeting scheduling
   - Add verification history and analytics

## 🆘 Support

If you encounter issues:

1. Check the browser console for JavaScript errors
2. Review server logs for backend errors
3. Test API endpoints independently
4. Verify configuration settings
5. Check CORS and network connectivity

For additional help, refer to:
- VeriFlow backend documentation
- Zendesk App Framework documentation
- Browser developer tools for debugging
