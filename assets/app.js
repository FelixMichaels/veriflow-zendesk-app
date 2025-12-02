// VeriFlow Zendesk App - Main JavaScript
class VeriFlowZendeskApp {
    constructor() {
        this.client = null;
        this.ticket = null;
        this.requester = null;
        this.currentAgent = null; // Store current logged in agent
        this.verificationSession = null;
        this.settings = {};
        this.isDemoMode = false;
        this.checklistState = {}; // Store checklist completion state
        this.isProcessingMeeting = false; // Prevent duplicate meeting operations
        this.googleAuth = null; // Google OAuth instance
        this.isGoogleSignedIn = false; // Google sign-in status
        this.googleUser = null; // Google user info
        this.currentTheme = 'light'; // Default theme
        
        // Initialize theme from localStorage if available
        this.initializeThemeFromStorage();
        
        this.init();
    }

    async init() {
        try {
            // Check if we're running in Zendesk or demo mode
            if (typeof ZAFClient !== 'undefined') {
                console.log('🔧 Running in ZENDESK MODE');
                // Initialize Zendesk App Framework
                this.client = ZAFClient.init();
                
                // Simple fixed height resize - reliable and working
                await this.client.invoke('resize', { width: '100%', height: '600px' });
                
                // Detect and apply Zendesk theme
                await this.detectAndApplyTheme();
                
                // Set up theme change listener
                this.setupThemeListener();
                
                // Check if we can read app settings to determine if we should use demo mode
                try {
                    const testSettings = await this.client.metadata();
                    if (testSettings && testSettings.settings && Object.keys(testSettings.settings).length > 0) {
                        this.isDemoMode = false;
                        this.settings = testSettings.settings;
                        console.log('✅ App settings accessible, running in REAL mode');
                        console.log('✅ Settings loaded:', testSettings.settings);
                    } else {
                        this.isDemoMode = true;
                        console.log('⚠️ No app settings found, using demo mode');
                    }
                } catch (error) {
                    this.isDemoMode = true;
                    console.log('⚠️ Cannot access app settings, using demo mode:', error.message);
                }
                
                const demoIndicatorEl = document.getElementById('demoIndicator');
                if (demoIndicatorEl) demoIndicatorEl.style.display = this.isDemoMode ? 'block' : 'none';
                
                // Try to get context, but do NOT block init if it takes too long
                try {
                    const contextPromise = this.client.context();
                    const context = await Promise.race([
                        contextPromise,
                        new Promise((_, reject) => setTimeout(() => reject(new Error('context timeout')), 1500))
                    ]);
                                        if (context) {
                        console.log('🔧 Raw Zendesk context:', context);
                        
                        // Try multiple ways to get ticket data
                        this.ticket = context.ticket || context.ticketId || null;
                        this.requester = context.requester || context.currentUser || context.user || this.requester;
                        
                        console.log('🔧 Zendesk context parsed:', { 
                            ticket: this.ticket, 
                            requester: this.requester,
                            contextKeys: Object.keys(context)
                        });
                        
                        // Enhanced: Try to get additional ticket field data
                        if (this.ticket && this.ticket.id) {
                            console.log('🔍 Fetching enhanced ticket data for ticket ID:', this.ticket.id);
                            await this.fetchTicketFieldData();
                        } else if (context.ticketId) {
                            // If we have ticketId but not full ticket object
                            console.log('🔍 Got ticketId, fetching ticket data:', context.ticketId);
                            this.ticket = { id: context.ticketId };
                            await this.fetchTicketFieldData();
                        }
                    }
                } catch (ctxErr) {
                    console.warn('⚠️ Using fallback requester due to context issue:', ctxErr?.message || ctxErr);
                    if (!this.requester) {
                        this.requester = { name: 'Requester', email: 'requester@example.com' };
                    }
                }
            } else {
                // Demo mode - use mock data
                console.log('🔧 Running in DEMO MODE - Use mock data for testing');
                this.isDemoMode = true;
                this.ticket = {
                    id: 'DEMO-12345',
                    assigneeId: 'agent-demo'
                };
                this.requester = {
                    name: 'John Doe',
                    email: 'john.doe@example.com'
                };
                this.currentAgent = {
                    name: 'Demo Agent',
                    email: 'demo.agent@example.com',
                    id: 'demo-agent-1'
                };
                this.settings = {
                    veriflow_api_url: 'https://demo.veriflow.com', // Placeholder URL for demo
                    veriflow_api_key: null
                };
                
                // Show demo indicator
                const demoIndicator = document.getElementById('demoIndicator');
                if (demoIndicator) {
                    demoIndicator.style.display = 'block';
                }
            }
            
            // If we're in demo mode but have Zendesk context, use real data
            if (this.isDemoMode && this.client && this.requester && this.requester.name && this.requester.email) {
                console.log('🔧 Demo mode with real Zendesk data - using actual requester info');
            } else if (this.isDemoMode && this.client && this.ticket) {
                console.log('🔧 Demo mode with Zendesk client and ticket - will fetch real data');
            } else if (this.isDemoMode) {
                console.log('🔧 Demo mode with mock data - no real Zendesk context');
            }
            
            console.log('🔧 App initialized with:', {
                isDemoMode: this.isDemoMode,
                ticket: this.ticket,
                requester: this.requester
            });
            
            // Test app settings access
            console.log('🔧 Testing app settings access...');
            try {
                const testResult = await this.client.metadata();
                console.log('🔧 App settings test result:', testResult);
                console.log('🔧 Settings keys:', testResult?.settings ? Object.keys(testResult.settings) : 'No settings');
            } catch (error) {
                console.error('❌ App settings test failed:', error);
            }
            
            // Initialize Google OAuth after Zendesk client is ready
            await this.initializeGoogleAuth();
            
            // Initialize the app
            await this.initializeApp();
            
        } catch (error) {
            console.error('Failed to initialize VeriFlow app:', error);
            // Fallback to demo mode if initialization fails
            console.log('🔧 Falling back to DEMO MODE due to initialization error');
            this.isDemoMode = true;
            this.ticket = {
                id: 'DEMO-12345',
                assigneeId: 'agent-demo'
            };
            this.requester = {
                name: 'John Doe',
                email: 'john.doe@example.com'
            };
            this.currentAgent = {
                name: 'Demo Agent',
                email: 'demo.agent@example.com',
                id: 'demo-agent-1'
            };
            this.settings = {
                veriflow_api_url: 'https://demo.veriflow.com',
                veriflow_api_key: null
            };
            
            // Show demo indicator
            const demoIndicator = document.getElementById('demoIndicator');
            if (demoIndicator) {
                demoIndicator.style.display = 'block';
            }
            
            // Try to initialize Google OAuth (might work in demo mode)
            await this.initializeGoogleAuth();
            
            // Try to initialize again
            await this.initializeApp();
        }
    }

    async initializeApp() {
        console.log('🔧 Starting app initialization...');
        
        // Show loading state
        this.showLoading();
        
        // Add timeout fallback to prevent infinite loading
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Initialization timeout')), 5000);
        });
        
        try {
            console.log('🔧 App initialization - isDemoMode:', this.isDemoMode);
            
            // Race between normal initialization and timeout
            await Promise.race([
                this.performInitialization(),
                timeoutPromise
            ]);
            
        } catch (error) {
            console.error('Failed to initialize app:', error);
            // Fallback: just show the content directly
            console.log('🔧 Fallback: showing content directly...');
            this.showNoVerification();
            this.setupEventListeners();
        }
    }

    async performInitialization() {
            // Simulate loading delay in demo mode
            if (this.isDemoMode) {
            console.log('🔧 Demo mode - simulating loading delay...');
                await new Promise(resolve => setTimeout(resolve, 1500));
            console.log('🔧 Demo mode - loading delay complete');
            }
            
            // Check if there's an existing verification session for this requester
        console.log('🔧 Checking verification status...');
            await this.checkVerificationStatus();
        console.log('🔧 Verification status check complete');
            
            // Set up event listeners - IMPORTANT: This must happen after DOM is ready
        console.log('🔧 Setting up event listeners...');
            this.setupEventListeners();
        console.log('🔧 Event listeners setup complete');
    }

    async checkVerificationStatus() {
        console.log('🔧 checkVerificationStatus called - isDemoMode:', this.isDemoMode);
        
        try {
            if (this.isDemoMode) {
                console.log('🔧 Demo mode detected - simulating no existing verification...');
                // Demo mode - simulate no existing verification
                await new Promise(resolve => setTimeout(resolve, 500));
                console.log('🔧 Demo mode - calling showNoVerification...');
                this.showNoVerification();
                console.log('🔧 Demo mode - showNoVerification complete');
                return;
            }
            
            // This code should never run in demo mode, but just in case
            console.log('🔧 Not in demo mode - this should not happen');
                    this.showNoVerification();
            
        } catch (error) {
            console.error('Error checking verification status:', error);
            // Always fall back to showNoVerification in demo mode
            console.log('🔧 Demo mode error - falling back to showNoVerification...');
                this.showNoVerification();
        }
    }

    async createVerificationSession() {
        try {
            // Ensure requester is always defined
            if (!this.requester || !this.requester.name || !this.requester.email) {
                console.log('🔧 Requester not defined, using fallback values');
                this.requester = {
                    name: 'John Doe',
                    email: 'john.doe@example.com'
                };
            }
            
            this.showLoading();
            
            if (this.isDemoMode) {
                // Demo mode - simulate session creation
                await new Promise(resolve => setTimeout(resolve, 2000));
                
                this.verificationSession = {
                    id: 'DEMO-SESSION-' + Date.now(),
                    status: 'pending',
                    createdAt: new Date().toISOString(),
                    employeeName: this.requester.name,
                    employeeEmail: this.requester.email
                };
                
                this.showVerificationStatus();
                this.showSuccess('Verification session created successfully! (Demo Mode - Real Zendesk integration)');
                
                // Store verification history
                await this.storeVerificationHistory('Verification Session Created', {
                    sessionId: this.verificationSession.id,
                    status: 'pending',
                    mode: 'demo'
                });
                
                return;
            }
            
            const apiUrl = await this.getSetting('veriflow_api_url');
            const apiKey = await this.getSetting('veriflow_api_key');
            
            const sessionData = {
                employeeName: this.requester.name,
                employeeEmail: this.requester.email,
                ticket: {
                    title: `Identity verification requested from Zendesk ticket #${this.ticket.id}`,
                    description: `Verification initiated by support agent from Zendesk ticket ${this.ticket.id}`,
                    source: 'zendesk',
                    priority: 'medium'
                },
                requestedBy: {
                    method: 'zendesk',
                    ticketId: this.ticket.id,
                    agentId: this.ticket.assigneeId
                }
            };

            const headers = {
                'Content-Type': 'application/json'
            };

            if (apiKey) {
                headers['Authorization'] = `Bearer ${apiKey}`;
            }

            const response = await fetch(`${apiUrl}/api/verification`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(sessionData)
            });

            if (response.ok) {
                const data = await response.json();
                this.verificationSession = data.data;
                
                // Add comment to Zendesk ticket
                await this.addTicketComment(`🔐 Identity verification session created: ${data.data.id}\nStatus: ${data.data.status}\nVeriFlow Link: ${window.location.origin}/verification/${data.data.id}`);
                
                this.showVerificationStatus();
                this.showSuccess('Verification session created successfully!');
            } else {
                throw new Error('Failed to create verification session');
            }
            
        } catch (error) {
            console.error('Error creating verification session:', error);
            if (this.isDemoMode) {
                // In demo mode, don't show error, just create the session
                console.log('🔧 Demo mode: Creating mock session despite error');
                
                // Double-check requester is defined even in catch block
                if (!this.requester || !this.requester.name || !this.requester.email) {
                    this.requester = {
                        name: 'John Doe',
                        email: 'john.doe@example.com'
                    };
                }
                
                this.verificationSession = {
                    id: 'DEMO-SESSION-' + Date.now(),
                    status: 'pending',
                    createdAt: new Date().toISOString(),
                    employeeName: this.requester.name,
                    employeeEmail: this.requester.email
                };
                this.showVerificationStatus();
                this.showSuccess('Verification session created successfully! (Demo Mode)');
            } else {
                // If API fails, fall back to demo mode for testing
                if (error.message.includes('Failed to fetch') || error.message.includes('ERR_NAME_NOT_RESOLVED')) {
                    console.log('🔄 API unavailable, falling back to demo mode for testing');
                    this.isDemoMode = true;
                    this.settings = {
                        veriflow_api_url: 'https://demo.veriflow.com',
                        google_client_id: this.googleClientId,
                        google_auth_mode: 'full_access'
                    };
                    
                    // Try Google OAuth again in demo mode
                    await this.initializeGoogleAuth();
                    
                    // Show demo verification
                    this.showVerificationStatus({
                        id: 'demo-session-' + Date.now(),
                        status: 'active',
                        meetingLink: 'https://meet.google.com/demo-test',
                        meetingPlatform: 'Google Meet',
                        meetingDate: new Date().toISOString(),
                        meetingTime: new Date().toLocaleTimeString()
                    });
                    return;
                }
                
                this.showError('Failed to create verification session');
                this.showNoVerification();
            }
        }
    }

    // Enhanced: Fetch additional ticket field data from Zendesk
    async fetchTicketFieldData() {
        try {
            if (!this.client || !this.ticket) return;
            
            // Get ticket details, requester, and current agent explicitly
            const [ticketData, requesterData, currentUserData] = await Promise.all([
                this.client.get('ticket'),
                this.client.get('ticket.requester').catch(() => ({})),
                this.client.get('currentUser').catch(() => ({}))
            ]);
            if (ticketData && ticketData.ticket) {
                const ticket = ticketData.ticket;
                
                // Extract requester information from ticket fields
                const requesterFromTicket = ticket.requester;
                const requesterFromGet = requesterData && (requesterData['ticket.requester'] || requesterData.ticket?.requester);
                const requester = requesterFromGet || requesterFromTicket;
                if (requester) {
                    this.requester = {
                        name: requester.name || this.requester?.name || 'Requester',
                        email: requester.email || this.requester?.email || 'requester@example.com',
                        id: requester.id || this.requester?.id
                    };
                }
                
                // Extract current agent information
                const currentUser = currentUserData && (currentUserData.currentUser || currentUserData['currentUser']);
                if (currentUser) {
                    this.currentAgent = {
                        name: currentUser.name || 'Support Agent',
                        email: currentUser.email || 'agent@example.com',
                        id: currentUser.id
                    };
                    console.log('🔧 Current agent loaded:', this.currentAgent);
                }
                
                // Extract additional ticket metadata
                this.ticket = {
                    ...this.ticket,
                    subject: ticket.subject,
                    description: ticket.description,
                    priority: ticket.priority,
                    status: ticket.status,
                    assigneeId: ticket.assignee?.id || ticket.assigneeId,
                    customFields: ticket.customFields || {}
                };
                
                console.log('🔧 Enhanced ticket data loaded:', { 
                    requester: this.requester, 
                    ticket: this.ticket 
                });
                
                // Update debug panel with pulled data
                this.updateDebugPanel('pulled', this.getPulledData());

                // If UI is showing placeholder, refresh it with real data
                const statusEl = document.getElementById('verificationStatus');
                if (statusEl && (!this.verificationSession)) {
                    this.showNoVerification();
                }
            }
        } catch (error) {
            console.warn('⚠️ Could not fetch enhanced ticket data:', error);
        }
    }

    // Ensure requester info is loaded from Zendesk when needed
    async ensureRequesterLoaded() {
        if (this.requester && this.requester.name && this.requester.email) return true;
        try {
            if (!this.client) return false;
            const requesterData = await this.client.get('ticket.requester');
            const r = requesterData && (requesterData['ticket.requester'] || requesterData.ticket?.requester);
            if (r) {
                this.requester = {
                    name: r.name || this.requester?.name || 'Requester',
                    email: r.email || this.requester?.email || 'requester@example.com',
                    id: r.id || this.requester?.id
                };
                this.updateDebugPanel('pulled', this.getPulledData());
                return true;
            }
        } catch (_) {}
        return false;
    }

    // Enhanced: Add internal note (agent only) to ticket — auto-save after posting
    async addInternalNote(message) {
        try {
            if (!this.client) return false;
            
            // Use correct ZAF API to add internal comment
            await this.client.set('comment.type', 'internalNote');
            await this.client.invoke('comment.appendText', message + '\n');
            await this.client.invoke('ticket.save');
            console.log('✅ Internal note posted and saved to ticket');
            return true;
        } catch (error) {
            console.error('❌ Failed to post internal note:', error);
            return false;
        }
    }

    // Enhanced: Add public reply to ticket — paste only, do not submit
    async addPublicReply(message) {
        try {
            if (!this.client) return false;
            await this.client.set('comment.type', 'publicReply');
            await this.client.invoke('comment.appendText', message + '\n');
            console.log('✅ Public reply pasted into composer (not saved)');
            return true;
        } catch (error) {
            console.error('❌ Failed to paste public reply:', error);
            return false;
        }
    }

    // Add verification history as internal note (simplified approach)
    async addVerificationHistoryEvent(action, details = {}) {
        try {
            if (!this.client) return false;
            
            // Format verification history as internal note
            const historyMessage = `🔐 Verification History: ${action}\n` +
                `Time: ${new Date().toLocaleString()}\n` +
                `Details: ${JSON.stringify(details, null, 2)}`;
            
            // Use internal note since Events section isn't directly accessible
            await this.addInternalNote(historyMessage);
            console.log('✅ Verification history stored as internal note');
            return true;
            
        } catch (error) {
            console.error('❌ Failed to create verification history event:', error);
            return false;
        }
    }

    // Enhanced: Store verification history in ticket context
    async storeVerificationHistory(action, details = {}) {
        try {
            if (!this.client || !this.ticket) return false;
            
            const historyEntry = {
                timestamp: new Date().toISOString(),
                action: action,
                details: details,
                sessionId: this.verificationSession?.id,
                agentId: this.ticket.assigneeId || 'current_user'
            };
            
            // Store verification history locally only (not pushed to Zendesk)
            // await this.addVerificationHistoryEvent(action, details);
            
            // Update debug panel
            this.updateDebugPanel('pushed', {
                type: 'history',
                action: action,
                timestamp: historyEntry.timestamp,
                details: details
            });
            
            console.log('✅ Verification history stored locally (not pushed to Zendesk)');
            return true;
        } catch (error) {
            console.error('❌ Failed to store verification history:', error);
            return false;
        }
    }

    // Debug panel management
    toggleDebugPanel() {
        const debugPanel = document.getElementById('debugPanel');
        const showDebugBtn = document.getElementById('showDebug');
        
        if (debugPanel.style.display === 'none') {
            debugPanel.style.display = 'block';
            showDebugBtn.textContent = '🔒';
            showDebugBtn.title = 'Hide Debug Panel';
            this.updateDebugPanel('pulled', this.getPulledData());
        } else {
            debugPanel.style.display = 'none';
            showDebugBtn.textContent = '🔍';
            showDebugBtn.title = 'Show Debug Panel';
        }
    }

    // Get data that was pulled from Zendesk
    getPulledData() {
        return {
            ticket: this.ticket,
            requester: this.requester,
            context: {
                isDemoMode: this.isDemoMode,
                hasClient: !!this.client,
                hasTicket: !!this.ticket
            }
        };
    }

    // Update debug panel with new data
    updateDebugPanel(type, data) {
        const pulledEl = document.getElementById('pulledData');
        const pushedEl = document.getElementById('pushedData');
        
        if (type === 'pulled' && pulledEl) {
            pulledEl.innerHTML = `
                <div class="debug-item">
                    <strong>Ticket ID:</strong> ${data.ticket?.id || 'N/A'}<br>
                    <strong>Requester:</strong> ${data.requester?.name || 'N/A'} (${data.requester?.email || 'N/A'})<br>
                    <strong>Context:</strong> Demo: ${data.context.isDemoMode}, Client: ${data.context.hasClient}, Ticket: ${data.context.hasTicket}
                </div>
            `;
        } else if (type === 'pushed' && pushedEl) {
            const existingContent = pushedEl.innerHTML;
            const newItem = `
                <div class="debug-item">
                    <strong>${data.action || 'Action'}:</strong> ${new Date().toLocaleTimeString()}<br>
                    <strong>Type:</strong> ${data.type || 'N/A'}<br>
                    <strong>Details:</strong> ${JSON.stringify(data.details || {}, null, 2)}
                </div>
            `;
            pushedEl.innerHTML = newItem + existingContent;
        }
    }

    // Initialize Google OAuth
    async initializeGoogleAuth() {
        try {
            console.log('🔧 Starting Google OAuth initialization...');
            console.log('🔧 Zendesk client status:', this.client ? 'Ready' : 'Not ready');
            console.log('🔧 Demo mode:', this.isDemoMode);
            
            // Get all app settings for debugging
            try {
                const allSettings = await this.getAllSettings();
                console.log('🔧 All app settings:', allSettings);
            } catch (error) {
                console.error('❌ Failed to get all settings:', error);
            }
            
            // Get Google Client ID from app settings
            this.googleClientId = await this.getSetting('google_client_id');
            console.log('🔧 Google Client ID retrieved:', this.googleClientId ? 'YES' : 'NO');
            console.log('🔧 Google Client ID value:', this.googleClientId);
            
            // Force try to read settings directly, even in demo mode
            if (!this.googleClientId && this.client) {
                console.log('🔧 Forcing direct settings read...');
                try {
                    const forceMetadata = await this.client.metadata();
                    console.log('🔧 Force settings result:', forceMetadata);
                    if (forceMetadata && forceMetadata.settings && forceMetadata.settings.google_client_id) {
                        this.googleClientId = forceMetadata.settings.google_client_id;
                        console.log('✅ Found Client ID via force read:', this.googleClientId);
                    }
                } catch (error) {
                    console.error('❌ Force settings read failed:', error);
                }
            }
            
            if (!this.googleClientId) {
                console.warn('⚠️ No Google Client ID configured, using fallback meeting generation');
                return;
            }

            // Check if gapi is available
            if (typeof gapi === 'undefined') {
                console.error('❌ Google API (gapi) not loaded');
                return;
            }
            console.log('✅ Google API (gapi) is available');

            // Initialize Google API
            console.log('🔧 Loading Google Auth2...');
            await new Promise((resolve, reject) => {
                gapi.load('auth2', {
                    callback: () => {
                        console.log('✅ Google Auth2 loaded successfully');
                        resolve();
                    },
                    onerror: (error) => {
                        console.error('❌ Failed to load Google Auth2:', error);
                        reject(error);
                    }
                });
            });

            // Initialize Google Auth
            console.log('🔧 Initializing Google Auth with Client ID:', this.googleClientId);
            await gapi.auth2.init({
                client_id: this.googleClientId,
                scope: 'https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events'
            });

            this.googleAuth = gapi.auth2.getAuthInstance();
            console.log('✅ Google OAuth initialized successfully');
            
            // Check if user is already signed in
            if (this.googleAuth.isSignedIn.get()) {
                this.isGoogleSignedIn = true;
                this.googleUser = this.googleAuth.currentUser.get();
                console.log('✅ User already signed in to Google');
            } else {
                console.log('ℹ️ User not signed in to Google yet');
            }
            
        } catch (error) {
            console.error('❌ Failed to initialize Google OAuth:', error);
            console.error('❌ Error details:', JSON.stringify(error, null, 2));
            console.error('❌ Error message:', error.message);
            console.error('❌ Error type:', error.constructor.name);
            this.googleAuth = null;
        }
    }

    // Sign in to Google
    async signInToGoogle() {
        try {
            if (!this.googleAuth) {
                throw new Error('Google OAuth not initialized');
            }

            const user = await this.googleAuth.signIn();
            this.isGoogleSignedIn = true;
            this.googleUser = user;
            console.log('✅ User signed in to Google:', user.getBasicProfile().getName());
            return true;
            
        } catch (error) {
            console.error('❌ Failed to sign in to Google:', error);
            this.showError('Google sign-in failed. Please try again.');
            return false;
        }
    }

    // Create real Google Calendar event with Meet
    async createGoogleCalendarEvent(meetingData) {
        try {
            if (!this.isGoogleSignedIn || !this.googleUser) {
                // Try to sign in first
                const signedIn = await this.signInToGoogle();
                if (!signedIn) {
                    throw new Error('Google sign-in required');
                }
            }

            // Get access token
            const authResponse = this.googleUser.getAuthResponse();
            const accessToken = authResponse.access_token;

            // Create calendar event
            const event = {
                summary: `VeriFlow Identity Verification - ${this.requester?.name || 'Client'}`,
                description: `Identity verification session via Google Meet.\n\nSession ID: ${meetingData.meetingId}\nRequester: ${this.requester?.name || 'Unknown'}\nEmail: ${this.requester?.email || 'Unknown'}`,
                start: {
                    dateTime: meetingData.startTime,
                    timeZone: 'UTC'
                },
                end: {
                    dateTime: meetingData.endTime,
                    timeZone: 'UTC'
                },
                attendees: [
                    { email: this.requester?.email || 'requester@example.com' }
                ],
                conferenceData: {
                    createRequest: {
                        requestId: `veriflow-${Date.now()}`,
                        conferenceSolutionKey: {
                            type: 'hangoutsMeet'
                        }
                    }
                },
                reminders: {
                    useDefault: false,
                    overrides: [
                        { method: 'popup', minutes: 10 },
                        { method: 'email', minutes: 1440 }
                    ]
                }
            };

            // Make API call to create event
            const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(event)
            });

            if (!response.ok) {
                throw new Error(`Google Calendar API error: ${response.status}`);
            }

            const result = await response.json();
            console.log('✅ Google Calendar event created:', result);

            return {
                displayCode: meetingData.displayCode,
                meetingUrl: result.hangoutLink || result.htmlLink,
                meetingId: meetingData.meetingId,
                directMeetUrl: result.hangoutLink || 'https://meet.google.com',
                startTime: meetingData.startTime,
                endTime: meetingData.endTime,
                calendarEventId: result.id
            };

        } catch (error) {
            console.error('❌ Failed to create Google Calendar event:', error);
            // Fallback to enhanced calendar URL
            return this.generateFallbackMeetingUrl();
        }
    }

    // Fallback meeting generation (enhanced calendar URLs)
    generateFallbackMeetingUrl() {
        const now = new Date();
        const startTime = new Date(now.getTime() + 2 * 60000); // 2 minutes from now
        const endTime = new Date(startTime.getTime() + 60 * 60000); // 1 hour duration
        
        // Format dates for Google Calendar (YYYYMMDDTHHMMSSZ)
        const formatDate = (date) => {
            return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        };
        
        const startFormatted = formatDate(startTime);
        const endFormatted = formatDate(endTime);
        
        // Create unique meeting details
        const meetingId = `VERIFLOW-${Date.now()}`;
        const meetingTitle = `VeriFlow Identity Verification - ${this.requester?.name || 'Client'}`;
        const meetingDescription = `Identity verification session via Google Meet.\n\nSession ID: ${meetingId}\nRequester: ${this.requester?.name || 'Unknown'}\nEmail: ${this.requester?.email || 'Unknown'}`;
        
        // Enhanced Google Calendar URL with auto-save and Meet integration
        const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(meetingTitle)}&dates=${startFormatted}/${endFormatted}&details=${encodeURIComponent(meetingDescription)}&add=${encodeURIComponent(this.requester?.email || '')}&sf=true&output=xml&ctz=UTC&location=Google%20Meet&reminders=popup,10&reminders=email,1440`;
        
        // Generate display code for the UI
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        let displayCode = '';
        for (let i = 0; i < 3; i++) {
            displayCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        displayCode += '-';
        for (let i = 0; i < 4; i++) {
            displayCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        displayCode += '-';
        for (let i = 0; i < 3; i++) {
            displayCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        
        return {
            displayCode: displayCode,
            meetingUrl: 'https://meet.new',
            meetingId: meetingId,
            directMeetUrl: 'https://meet.new',
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString()
        };
    }

    // Generate meeting URL (now tries real Google API first)
    async generateMeetingUrl() {
        const now = new Date();
        const startTime = new Date(now.getTime() + 2 * 60000); // 2 minutes from now
        const endTime = new Date(startTime.getTime() + 60 * 60000); // 1 hour duration
        
        // Create unique meeting details
        const meetingId = `VERIFLOW-${Date.now()}`;
        const displayCode = this.generateDisplayCode();
        
        const meetingData = {
            displayCode: displayCode,
            meetingId: meetingId,
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString()
        };

        // Try to create real Google Calendar event first
        console.log('🔧 Checking Google OAuth status...');
        console.log('🔧 Google Client ID:', this.googleClientId ? 'Present' : 'Missing');
        console.log('🔧 Google Auth:', this.googleAuth ? 'Initialized' : 'Not initialized');
        
        if (this.googleClientId && this.googleAuth) {
            try {
                console.log('🔧 Attempting to create real Google Calendar event...');
                const result = await this.createGoogleCalendarEvent(meetingData);
                console.log('✅ Real Google Calendar event created:', result);
                return result;
            } catch (error) {
                console.warn('⚠️ Failed to create real Google event, using fallback:', error);
            }
        } else {
            console.log('⚠️ Google OAuth not ready, using fallback');
        }

        // Fallback to enhanced calendar URL
        console.log('🔧 Using fallback calendar URL generation');
        return this.generateFallbackMeetingUrl();
    }

    // Generate display code for meetings
    generateDisplayCode() {
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        let displayCode = '';
        for (let i = 0; i < 3; i++) {
            displayCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        displayCode += '-';
        for (let i = 0; i < 4; i++) {
            displayCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        displayCode += '-';
        for (let i = 0; i < 3; i++) {
            displayCode += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return displayCode;
    }

    openChecklistModal() {
        const modal = document.getElementById('checklistModal');
        const content = document.getElementById('checklistContent');
        if (!modal || !content) return;
        
        // Render checklist content with saved state
        content.innerHTML = `
            <div class="verification-checklist" style="margin:0; padding:0; border:none; background:transparent;">
                <div class="checklist-items">
                    <div class="checklist-item">
                        <input type="checkbox" class="checklist-checkbox" id="cl1" ${this.checklistState.cl1 ? 'checked' : ''}>
                        <label for="cl1">Requester joined meeting</label>
                    </div>
                    <div class="checklist-item">
                        <input type="checkbox" class="checklist-checkbox" id="cl2" ${this.checklistState.cl2 ? 'checked' : ''}>
                        <label for="cl2">Identity document presented</label>
                    </div>
                    <div class="checklist-item">
                        <input type="checkbox" class="checklist-checkbox" id="cl3" ${this.checklistState.cl3 ? 'checked' : ''}>
                        <label for="cl3">Document authenticity verified</label>
                    </div>
                    <div class="checklist-item">
                        <input type="checkbox" class="checklist-checkbox" id="cl4" ${this.checklistState.cl4 ? 'checked' : ''}>
                        <label for="cl4">Face match confirmed</label>
                    </div>
                    <div class="checklist-item">
                        <input type="checkbox" class="checklist-checkbox" id="cl5" ${this.checklistState.cl5 ? 'checked' : ''}>
                        <label for="cl5">Verification completed</label>
                    </div>
                </div>
            </div>
        `;
        
        this.setupChecklistEventListeners();
        modal.style.display = 'flex';
        
        // Add click outside to close functionality
        this.setupClickOutsideToClose();
    }

    setupClickOutsideToClose() {
        const modal = document.getElementById('checklistModal');
        if (!modal) return;
        
        // Remove any existing listener
        modal.removeEventListener('click', this.handleModalClick);
        
        // Add new listener
        this.handleModalClick = (event) => {
            if (event.target === modal) {
                this.closeChecklistModal();
            }
        };
        
        modal.addEventListener('click', this.handleModalClick);
    }

    closeChecklistModal() {
        const modal = document.getElementById('checklistModal');
        if (modal) {
            modal.style.display = 'none';
            // Remove click outside listener
            modal.removeEventListener('click', this.handleModalClick);
        }
    }

    async startInstantMeeting() {
        try {
            // Prevent duplicate processing
            if (this.isProcessingMeeting) {
                console.log('🔧 Already processing meeting, skipping duplicate call');
                return;
            }
            this.isProcessingMeeting = true;
            
            console.log('🔧 Starting instant meeting, processing flag set to true');
            
            if (!this.verificationSession) {
                await this.createVerificationSession();
            }
            
            if (this.isDemoMode) {
                console.log('🔧 DEMO MODE: Starting instant meeting simulation');
                // Demo mode - simulate instant meeting
                await new Promise(resolve => setTimeout(resolve, 1500));
                
                const meetingData = await this.generateMeetingUrl(); // returns {displayCode, meetingUrl}
                const meetingUrl = meetingData.meetingUrl;
                const displayCode = meetingData.displayCode;
                
                this.verificationSession = {
                    ...this.verificationSession,
                    status: 'in_progress',
                    meetingPlatform: 'Google Meet',
                    videoCallLink: meetingUrl,
                    videoMeetingLink: meetingUrl,
                    meetingId: displayCode  // Store the display code
                };
                
                this.showVerificationStatus();
                
                // reveal Open Checklist button
                const openChecklistBtn = document.getElementById('openChecklist');
                if (openChecklistBtn) openChecklistBtn.style.display = 'block';
                
                this.showSuccess('Instant meeting started! (Click the link to join Google Meet)');
                
                // Store verification history
                await this.storeVerificationHistory('Instant Meeting Started', {
                    sessionId: this.verificationSession.id,
                    platform: 'Google Meet',
                    meetingUrl: meetingUrl,
                    status: 'in_progress'
                });
                
                // Add public reply to ticket (simple format)
                await this.addPublicTicketReply(`Hi ${this.requester.name},\n\nYour identity verification meeting has been started!\n\nMeeting Link: ${meetingData.meetingUrl}\n\nClick the link above to join the Google Meet room. If you have any issues, please reply to this ticket.\n\nBest regards,`);
                
                console.log('🔧 DEMO MODE: Instant meeting completed, returning early');
                this.isProcessingMeeting = false; // Reset flag
                return;
            }
            
            // Guard clause: Don't run real API in demo mode
            if (this.isDemoMode) {
                console.log('🔧 DEMO MODE: Skipping real API call, already handled in demo path');
                this.isProcessingMeeting = false; // Reset flag
                return;
            }
            
            console.log('🔧 REAL API MODE: Attempting to start instant meeting via API');
            const apiUrl = await this.getSetting('veriflow_api_url');
            const apiKey = await this.getSetting('veriflow_api_key');
            
            const meetingData = {
                platform: 'google-meet', // Changed to Google Meet
                type: 'instant'
            };

            const headers = {
                'Content-Type': 'application/json'
            };

            if (apiKey) {
                headers['Authorization'] = `Bearer ${apiKey}`;
            }

            const response = await fetch(`${apiUrl}/api/verification/${this.verificationSession.id}/schedule-meeting`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(meetingData)
            });

            if (response.ok) {
                const data = await response.json();
                this.verificationSession = data.data;
                
                // Add public reply to ticket (simple format)
                await this.addPublicTicketReply(`Hi ${this.requester.name},\n\nYour identity verification meeting has been started!\n\nMeeting Link: ${data.data.videoCallLink || data.data.videoMeetingLink}\n\nClick the link above to join the Google Meet room. If you have any issues, please reply to this ticket.\n\nBest regards,`);
                
                this.showVerificationStatus();
                
                const openChecklistBtn = document.getElementById('openChecklist');
                if (openChecklistBtn) openChecklistBtn.style.display = 'block';
                
                this.showSuccess('Instant meeting started!');
                this.isProcessingMeeting = false; // Reset flag
            } else {
                throw new Error('Failed to start instant meeting');
            }
            
        } catch (error) {
            console.error('Error starting instant meeting:', error);
            this.isProcessingMeeting = false; // Reset flag on error
            
            if (this.isDemoMode) {
                // In demo mode, don't show error, just simulate success
                console.log('🔧 Demo mode: Creating mock meeting despite error');
                const meetingUrl = this.generateMeetingUrl();
                
                this.verificationSession = {
                    ...this.verificationSession,
                    status: 'in_progress',
                    meetingPlatform: 'Google Meet',
                    videoCallLink: meetingUrl.googleLike,
                    videoMeetingLink: meetingUrl.googleLike
                };
                this.showVerificationStatus();
                this.showSuccess('Instant meeting started! (Demo Mode)');
            } else {
                this.showError('Failed to start instant meeting');
            }
        }
    }

    async cancelMeeting() {
        try {
            if (!this.verificationSession) {
                this.showError('No verification session to cancel');
                return;
            }
            
            if (this.isDemoMode) {
                // Demo mode - simulate meeting cancellation
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                this.verificationSession = {
                    ...this.verificationSession,
                    status: 'pending',
                    meetingPlatform: null,
                    videoCallLink: null,
                    videoMeetingLink: null
                };
                
                // Hide checklist button and close modal
                const openChecklistBtn = document.getElementById('openChecklist');
                if (openChecklistBtn) openChecklistBtn.style.display = 'none';
                this.closeChecklistModal();
                
                this.showVerificationStatus();
                this.showSuccess('Meeting cancelled successfully! (Demo Mode)');
                
                // No public reply needed for cancellation - handled internally
                return;
            }
            
            const apiUrl = await this.getSetting('veriflow_api_url');
            const apiKey = await this.getSetting('veriflow_api_key');
            
            const headers = {};
            if (apiKey) {
                headers['Authorization'] = `Bearer ${apiKey}`;
            }

            const response = await fetch(`${apiUrl}/api/verification/${this.verificationSession.id}/meeting`, {
                method: 'DELETE',
                headers: headers
            });

            if (response.ok) {
                // Update local session data
                this.verificationSession = {
                    ...this.verificationSession,
                    status: 'pending',
                    meetingPlatform: null,
                    videoCallLink: null,
                    videoMeetingLink: null
                };
                
                const openChecklistBtn = document.getElementById('openChecklist');
                if (openChecklistBtn) openChecklistBtn.style.display = 'none';
                this.closeChecklistModal();
                
                // No public reply needed for cancellation - handled internally
                
                this.showVerificationStatus();
                this.showSuccess('Meeting cancelled successfully!');
            } else {
                throw new Error('Failed to cancel meeting');
            }
            
        } catch (error) {
            console.error('Error cancelling meeting:', error);
            this.showError('Failed to cancel meeting');
        }
    }

    async addTicketComment(comment) {
        try {
            if (this.isDemoMode && !this.client) {
                // Pure demo mode (no Zendesk)
                console.log('📝 Demo Mode - Would add ticket comment:', comment);
                return;
            }
            
            // Real Zendesk integration (even in demo mode)
            const result = await this.client.invoke('ticket.comment.append', comment);
            console.log('📝 Added comment to Zendesk ticket:', result);
            
            if (this.isDemoMode) {
                console.log('🔧 Demo Mode: Comment added to real Zendesk ticket');
            }
            
        } catch (error) {
            console.error('Failed to add ticket comment:', error);
            if (this.isDemoMode) {
                console.log('🔧 Demo Mode: Failed to add comment, but continuing with demo flow');
            }
        }
    }

    async addPublicTicketReply(reply) {
        try {
            if (this.isDemoMode && !this.client) {
                // Pure demo mode (no Zendesk)
                console.log('📝 Demo Mode - Would add public ticket reply:', reply);
                return;
            }
            
            // Use enhanced public reply method
            const result = await this.addPublicReply(reply);
            
            if (result) {
                console.log('📝 Added public reply to Zendesk ticket');
                
                // Store verification history
                await this.storeVerificationHistory('Public Reply Added', {
                    type: 'meeting_update',
                    content: reply.substring(0, 100) + '...' // Truncate for history
                });
            
            if (this.isDemoMode) {
                console.log('🔧 Demo Mode: Public reply added to real Zendesk ticket');
                }
            }
            
        } catch (error) {
            console.error('Failed to add public ticket reply:', error);
            if (this.isDemoMode) {
                console.log('🔧 Demo Mode: Failed to add public reply, but continuing with demo flow');
            }
        }
    }

    async getSetting(key) {
        try {
            if (this.isDemoMode) {
                return this.settings[key];
            }
            
            if (!this.client) {
                console.warn(`⚠️ Zendesk client not ready, cannot get setting ${key}`);
                return null;
            }
            
            const metadata = await this.client.metadata();
            return metadata?.settings?.[key];
        } catch (error) {
            console.error(`Failed to get setting ${key}:`, error);
            return null;
        }
    }

    async getAllSettings() {
        try {
            if (this.isDemoMode) {
                return this.settings;
            }
            
            if (!this.client) {
                console.warn('⚠️ Zendesk client not ready, cannot get settings');
                return null;
            }
            
            const metadata = await this.client.metadata();
            return metadata?.settings;
        } catch (error) {
            console.error('Failed to get all settings:', error);
            return null;
        }
    }

    setupEventListeners() {
        console.log('🔧 Setting up event listeners...');
        
        // Use event delegation on the app container
        const appContainer = document.getElementById('app');
        if (appContainer) {
            console.log('✅ App container found, setting up event delegation');
            
            appContainer.addEventListener('click', (event) => {
                const target = event.target;
                console.log('🔧 Click detected on:', target.tagName, target.id, target.className);
                
                // Handle button clicks
                if (target.id === 'startVerification' || target.closest('#startVerification')) {
                    console.log('🔧 Start verification button clicked');
                    event.preventDefault();
                    event.stopPropagation();
                    this.createVerificationSession();
                }
                else if (target.id === 'scheduleMeeting' || target.closest('#scheduleMeeting')) {
                    console.log('🔧 Schedule meeting button clicked');
                    event.preventDefault();
                    event.stopPropagation();
                    this.showScheduleMeetingModal();
                }
                else if (target.id === 'viewHistory' || target.closest('#viewHistory')) {
                    console.log('🔧 View history button clicked');
                    event.preventDefault();
                    event.stopPropagation();
                    this.showVerificationHistory();
                }
                else if (target.id === 'instantMeeting' || target.closest('#instantMeeting')) {
                    console.log('🔧 Instant meeting button clicked');
                    event.preventDefault();
                    event.stopPropagation();
                    this.startInstantMeeting();
                }

                else if (target.id === 'openChecklist' || target.closest('#openChecklist')) {
                    console.log('🔧 Open checklist clicked');
                    event.preventDefault();
                    event.stopPropagation();
                    this.openChecklistModal();
                }
            });
            
            console.log('✅ Event delegation setup complete');
        } else {
            console.error('❌ App container not found, cannot setup event delegation');
        }
        
        // Also try direct event listeners as backup
        this.setupDirectEventListeners();
    }
    
    setupDirectEventListeners() {
        console.log('🔧 Setting up direct event listeners as backup...');
        
        const buttons = [
            { id: 'startVerification', action: () => this.createVerificationSession() },
            { id: 'scheduleMeeting', action: () => this.showScheduleMeetingModal() },
            { id: 'viewHistory', action: () => this.showVerificationHistory() },
            { id: 'instantMeeting', action: () => this.startInstantMeeting() },
            { id: 'cancelMeeting', action: () => this.cancelMeeting() },
            { id: 'openChecklist', action: () => this.openChecklistModal() }
        ];
        
        buttons.forEach(button => {
            const element = document.getElementById(button.id);
            if (element) {
                element.addEventListener('click', (e) => {
                    console.log(`🔧 Direct listener: ${button.id} clicked`);
                    e.preventDefault();
                    e.stopPropagation();
                    button.action();
                });
                console.log(`✅ Direct listener added for ${button.id}`);
            } else {
                console.warn(`⚠️ Button ${button.id} not found for direct listener`);
            }
        });
    }

    showLoading() {
        console.log('🔧 Showing loading state...');
        
        const verificationStatusEl = document.getElementById('verificationStatus');
        const actionButtonsEl = document.getElementById('actionButtons');
        const quickActionsEl = document.getElementById('quickActions');
        const verificationDetailsEl = document.getElementById('verificationDetails');
        
        if (verificationStatusEl) {
            verificationStatusEl.innerHTML = `
                <div class="loading-spinner">
                    <div class="spinner"></div>
                    <p>Loading verification status...</p>
                    ${this.isDemoMode ? '<small style="color: #666;">Demo Mode - Simulating API calls</small>' : ''}
                </div>
            `;
            console.log('✅ Loading state shown');
        } else {
            console.error('❌ verificationStatus element not found in showLoading');
        }
        
        if (actionButtonsEl) {
            actionButtonsEl.style.display = 'none';
        } else {
            console.error('❌ actionButtons element not found in showLoading');
        }
        
        if (quickActionsEl) {
            quickActionsEl.style.display = 'none';
        } else {
            console.error('❌ quickActions element not found in showLoading');
        }
        
        if (verificationDetailsEl) {
            verificationDetailsEl.style.display = 'none';
        } else {
            console.error('❌ verificationDetails element not found in showLoading');
        }
        
        // Update status indicator
        this.updateStatusIndicator('pending');
        
        // Resize app to fit new content
        // this.resizeToContent(); // Removed as per edit hint
    }

    showNoVerification() {
        try {
            console.log('🔧 showNoVerification called - starting to show no verification state...');
        
        const verificationStatusEl = document.getElementById('verificationStatus');
        const actionButtonsEl = document.getElementById('actionButtons');
        const quickActionsEl = document.getElementById('quickActions');
        const verificationDetailsEl = document.getElementById('verificationDetails');
            
            const email = (this && this.requester && (this.requester.email || (this.requester.user && this.requester.user.email))) || 'requester@example.com';
        
        if (verificationStatusEl) {
            verificationStatusEl.innerHTML = `
                    <div class="verification-status pending" style="display: none;">
                        <h4>Ready to Start Verification</h4>
                        <p><strong>Requester:</strong> ${this.requester?.name || 'Not specified'}</p>
                        <p><strong>Email:</strong> ${this.requester?.email || 'Not specified'}</p>
                        <p>Click "Start Verification" to begin the identity verification process.</p>
                    ${this.isDemoMode ? '<small style="color: #666;">Demo Mode - Mock data</small>' : ''}
                </div>
            `;
            }
            
            if (actionButtonsEl) actionButtonsEl.style.display = 'block';
            if (quickActionsEl) quickActionsEl.style.display = 'none'; // Hide quick actions initially
            if (verificationDetailsEl) verificationDetailsEl.style.display = 'none';
        
        // Update status indicator
        this.updateStatusIndicator('pending');
        } catch (err) {
            console.error('❌ showNoVerification failed, rendering minimal fallback:', err);
            const verificationStatusEl = document.getElementById('verificationStatus');
            if (verificationStatusEl) {
                verificationStatusEl.innerHTML = `
                    <div class="verification-status pending">
                        <h4>Ready to Start Verification</h4>
                        <p><strong>Requester:</strong> ${this.requester?.name || 'Not specified'}</p>
                        <p><strong>Email:</strong> ${this.requester?.email || 'Not specified'}</p>
                        <p>Click "Start Verification" to begin the identity verification process.</p>
                    </div>
                `;
            }
        }
    }

    showVerificationStatus() {
        if (!this.verificationSession) return;
        
        const status = this.verificationSession.status || 'pending';
        const statusClass = status === 'completed' ? 'completed' : status === 'in_progress' ? 'in-progress' : 'pending';
        const meetingLink = this.verificationSession.videoCallLink || this.verificationSession.videoMeetingLink;
        const meetingPlatform = this.verificationSession.meetingPlatform || 'Not set';
        
        const verificationStatusEl = document.getElementById('verificationStatus');
        if (verificationStatusEl) {
            verificationStatusEl.innerHTML = `
            <div class="verification-status ${statusClass}">
                <h4>Verification ${status === 'completed' ? 'Completed' : status === 'in_progress' ? 'In Progress' : 'Pending'}</h4>
                    <p><strong>Requester:</strong> ${this.requester?.name || 'Not specified'}</p>
                    <p><strong>Email:</strong> ${this.requester?.email || 'Not specified'}</p>
                    <p><strong>Started:</strong> ${new Date(this.verificationSession.createdAt).toLocaleString()}</p>
                    <p><strong>Platform:</strong> ${meetingPlatform}</p>
                    ${meetingLink ? `<p><strong>Meeting:</strong> <a href="${meetingLink}" target="_blank" class="meeting-link">Join Meeting</a></p>` : ''}
                    ${this.isDemoMode ? '<small style="color: #666; margin-top: 12px; display: block;">Demo Mode - Mock data</small>' : ''}
            </div>
        `;
            // Make the verification status visible
            verificationStatusEl.style.display = 'block';
        }
        
        document.getElementById('actionButtons').style.display = 'none';
        document.getElementById('quickActions').style.display = 'block';
        // Keep the legacy bottom details hidden now that details render at the top
        const detailsBlock = document.getElementById('verificationDetails');
        if (detailsBlock) detailsBlock.style.display = 'none';
        
        // Show/hide buttons based on meeting status
        const instantMeetingBtn = document.getElementById('instantMeeting');
        const cancelMeetingBtn = document.getElementById('cancelMeeting');
        const openChecklistBtn = document.getElementById('openChecklist');
        
        if (this.verificationSession.meetingPlatform && this.verificationSession.videoMeetingLink) {
            // Meeting is active, show cancel button and checklist button
            if (instantMeetingBtn) instantMeetingBtn.style.display = 'none';
            if (cancelMeetingBtn) cancelMeetingBtn.style.display = 'block';
            if (openChecklistBtn) {
                openChecklistBtn.style.display = 'block';
                this.showChecklistProgress();
            }
        } else {
            // No meeting, show instant meeting button and checklist button
            if (instantMeetingBtn) instantMeetingBtn.style.display = 'block';
            if (cancelMeetingBtn) cancelMeetingBtn.style.display = 'none';
            if (openChecklistBtn) {
                openChecklistBtn.style.display = 'block';
                this.showChecklistProgress();
            }
        }
        
        // Top card now shows verification details; no need to update the legacy block
        
        // Update status indicator
        this.updateStatusIndicator(status || 'pending');
        
        // Resize app to fit new content
        // this.resizeToContent(); // Removed as per edit hint
    }

    updateVerificationDetails() {
        if (!this.verificationSession) return;
        
        document.getElementById('verificationStatusText').textContent = this.verificationSession.status;
        document.getElementById('verificationStartTime').textContent = new Date(this.verificationSession.createdAt).toLocaleString();
        document.getElementById('meetingPlatform').textContent = this.verificationSession.meetingPlatform || 'Not set';
        
        const meetingLink = this.verificationSession.videoCallLink || this.verificationSession.videoMeetingLink;
        if (meetingLink) {
            document.getElementById('meetingLink').href = meetingLink;
            document.getElementById('meetingLinkContainer').style.display = 'block';
        } else {
            document.getElementById('meetingLinkContainer').style.display = 'none';
        }
    }

    updateStatusIndicator(status) {
        const statusDot = document.querySelector('.status-dot');
        const statusText = document.querySelector('.status-text');
        
        if (statusDot && statusText) {
        statusDot.className = 'status-dot';
            if (status === 'completed' || status === 'in_progress') {
                statusDot.classList.add('active');
            }
        
        statusText.textContent = status === 'completed' ? 'Completed' : status === 'in_progress' ? 'Active' : 'Pending';
        }
    }

    showScheduleMeetingModal() {
        // This would open a modal for scheduling meetings
        // For now, we'll just show a message
        this.showSuccess('Meeting scheduling feature coming soon!');
    }

    showVerificationHistory() {
        // This would show verification history
        // For now, we'll just show a message
        this.showSuccess('Verification history feature coming soon!');
    }

    showSuccess(message) {
        // Simple success notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #30a64a;
            color: white;
            padding: 12px 16px;
            border-radius: 6px;
            font-size: 14px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    showError(message) {
        // Simple error notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #d93f4c;
            color: white;
            padding: 12px 16px;
            border-radius: 6px;
            font-size: 14px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    showChecklistProgress() {
        const progressEl = document.getElementById('checklistProgress');
        if (progressEl) {
            progressEl.style.display = 'block';
            this.updateProgressText();
        }
    }

    updateProgressText() {
        const progressText = document.getElementById('progressText');
        if (progressText) {
            const completed = Object.values(this.checklistState).filter(Boolean).length;
            progressText.textContent = `${completed} of 5 items completed`;
            
            // Update color based on progress
            if (completed === 5) {
                progressText.style.color = '#30a64a';
                progressText.style.fontWeight = '600';
            } else if (completed >= 3) {
                progressText.style.color = '#174ea6';
            } else {
                progressText.style.color = '#68737d';
            }
        }
    }

    setupChecklistEventListeners() {
        const checkboxes = document.querySelectorAll('.checklist-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const label = e.target.nextElementSibling;
                const id = e.target.id;
                
                // Save state
                this.checklistState[id] = e.target.checked;
                
                // Update visual appearance
                if (e.target.checked) {
                    label.style.textDecoration = 'line-through';
                    label.style.color = '#30a64a';
                } else {
                    label.style.textDecoration = 'none';
                    label.style.color = '#2f3941';
                }
                
                // Update progress indicator
                this.updateProgressText();
                
                console.log('🔧 Checklist item updated:', id, e.target.checked);
            });
        });
    }

    async completeVerification() {
        try {
            if (this.isDemoMode) {
                // Update session status
                this.verificationSession.status = 'completed';
                this.showVerificationStatus();
                this.showSuccess('Verification completed successfully! (Demo Mode)');
                
                // Close the modal
                this.closeChecklistModal();
                
                // Generate checklist summary for internal notes
                const completedItems = [];
                const checklistItems = [
                    { id: 'cl1', label: 'Requester joined meeting' },
                    { id: 'cl2', label: 'Identity document presented' },
                    { id: 'cl3', label: 'Document authenticity verified' },
                    { id: 'cl4', label: 'Face match confirmed' },
                    { id: 'cl5', label: 'Verification completed' }
                ];
                
                checklistItems.forEach(item => {
                    if (this.checklistState[item.id]) {
                        completedItems.push(`✓ ${item.label}`);
                    } else {
                        completedItems.push(`○ ${item.label}`);
                    }
                });
                
                // Add internal note with verification summary (auto-saves)
                const agentName = this.currentAgent?.name || 'Support Agent';
                const verificationSummary = `Verification Completed for ${this.requester.name}

Agent: ${agentName}
Completed: ${new Date().toLocaleString()}
Status: Verified

Verification Checklist:
${completedItems.join('\n')}

Verification completed by agent and documented internally.`;
                
                await this.addInternalNote(verificationSummary);
                
                // No public reply needed - checklist completion is internal only
                
                // Store verification history locally only (not pushed to Zendesk)
                await this.storeVerificationHistory('Verification Completed', {
                    status: 'completed',
                    requester: this.requester?.name || 'Unknown',
                    timestamp: new Date().toISOString()
                });
                
                return;
            }
            
            // Real API call would go here
            this.showSuccess('Verification completed successfully!');
            
            // Close the modal
            this.closeChecklistModal();
            
        } catch (error) {
            console.error('Error completing verification:', error);
            this.showError('Failed to complete verification');
        }
    }

    async addChecklistNotes() {
        const notes = prompt('Enter verification notes:');
        if (notes && notes.trim()) {
            try {
                if (this.isDemoMode) {
                    // Add internal comment with notes (auto-saves)
                    const agentName = this.currentAgent?.name || 'Support Agent';
                    await this.addInternalNote(`Verification Notes Added

${notes}

Agent: ${agentName}
Time: ${new Date().toLocaleString()}`);
                    
                    this.showSuccess('Notes added successfully! (Demo Mode)');
                    
                    // Close the modal after adding notes
                    this.closeChecklistModal();
                } else {
                    // Real API call would go here
                    this.showSuccess('Notes added successfully!');
                    this.closeChecklistModal();
                }
            } catch (error) {
                console.error('Error adding notes:', error);
                this.showError('Failed to add notes');
            }
        } else if (notes !== null) {
            // User clicked cancel or entered empty notes
            this.showError('Please enter valid notes');
        }
    }

    /**
     * Detect Zendesk theme and apply appropriate styling
     */
    async detectAndApplyTheme() {
        try {
            if (!this.client) {
                console.log('⚠️ No Zendesk client available for theme detection');
                return;
            }

            // Method 1: Try to get theme from app context
            try {
                const context = await this.client.context();
                if (context && context.theme) {
                    console.log('🎨 Theme detected from context:', context.theme);
                    this.applyTheme(context.theme);
                    return;
                }
            } catch (error) {
                console.log('⚠️ Could not get theme from context:', error.message);
            }

            // Method 2: Try to get theme from app instance
            try {
                const instance = await this.client.get('instance');
                if (instance && instance.theme) {
                    console.log('🎨 Theme detected from instance:', instance.theme);
                    this.applyTheme(instance.theme);
                    return;
                }
            } catch (error) {
                console.log('⚠️ Could not get theme from instance:', error.message);
            }

            // Method 3: Try to get theme from current user
            try {
                const currentUser = await this.client.get('currentUser');
                if (currentUser && currentUser.theme) {
                    console.log('🎨 Theme detected from currentUser:', currentUser.theme);
                    this.applyTheme(currentUser.theme);
                    return;
                }
            } catch (error) {
                console.log('⚠️ Could not get theme from currentUser:', error.message);
            }

            // Method 4: Check for CSS custom properties that Zendesk sets
            const zendeskTheme = this.detectThemeFromCSS();
            if (zendeskTheme) {
                console.log('🎨 Theme detected from CSS:', zendeskTheme);
                this.applyTheme(zendeskTheme);
                return;
            }

            // Method 5: Check for data attributes on body or html
            const dataTheme = document.body.getAttribute('data-theme') || 
                             document.documentElement.getAttribute('data-theme') ||
                             document.body.getAttribute('data-zendesk-theme');
            if (dataTheme) {
                console.log('🎨 Theme detected from data attributes:', dataTheme);
                this.applyTheme(dataTheme);
                return;
            }

            // Method 6: Try to detect theme from parent Zendesk page
            try {
                const parentTheme = this.detectThemeFromParentPage();
                if (parentTheme) {
                    console.log('🎨 Theme detected from parent page:', parentTheme);
                    this.applyTheme(parentTheme);
                    return;
                }
            } catch (error) {
                console.log('⚠️ Could not detect theme from parent page:', error.message);
            }

            console.log('⚠️ Could not detect Zendesk theme, using default light theme');
            this.applyTheme('light');

        } catch (error) {
            console.error('❌ Error detecting theme:', error);
            // Fallback to light theme
            this.applyTheme('light');
        }
    }

    /**
     * Detect theme from CSS custom properties that Zendesk sets
     */
    detectThemeFromCSS() {
        const root = document.documentElement;
        const computedStyle = getComputedStyle(root);
        
        // Check for Zendesk-specific CSS custom properties
        const zendeskBg = computedStyle.getPropertyValue('--zd-color-background');
        const zendeskText = computedStyle.getPropertyValue('--zd-color-text');
        const zendeskSurface = computedStyle.getPropertyValue('--zd-color-surface');
        
        if (zendeskBg || zendeskText || zendeskSurface) {
            // If we have Zendesk CSS variables, try to determine theme
            const bgColor = zendeskBg || computedStyle.getPropertyValue('background-color');
            if (bgColor) {
                // Simple heuristic: if background is dark, assume dark theme
                const rgb = bgColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
                if (rgb) {
                    const [r, g, b] = rgb.slice(1).map(Number);
                    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
                    return brightness < 128 ? 'dark' : 'light';
                }
            }
        }
        
        return null;
    }

    /**
     * Detect theme from parent Zendesk page
     */
    detectThemeFromParentPage() {
        try {
            // Try to access parent window (if we're in an iframe)
            if (window.parent && window.parent !== window) {
                const parentDoc = window.parent.document;
                
                // Check for Zendesk theme indicators in parent
                const zendeskBody = parentDoc.body;
                const zendeskHtml = parentDoc.documentElement;
                
                // Look for Zendesk-specific theme classes or attributes
                const themeClasses = ['theme-dark', 'dark-theme', 'zd-dark', 'zendesk-dark'];
                const hasDarkClass = themeClasses.some(cls => 
                    zendeskBody.classList.contains(cls) || 
                    zendeskHtml.classList.contains(cls)
                );
                
                if (hasDarkClass) {
                    return 'dark';
                }
                
                // Check for data attributes
                const parentTheme = zendeskBody.getAttribute('data-theme') || 
                                   zendeskHtml.getAttribute('data-theme') ||
                                   zendeskBody.getAttribute('data-zendesk-theme');
                
                if (parentTheme) {
                    return parentTheme.toLowerCase().includes('dark') ? 'dark' : 'light';
                }
                
                // Check for CSS custom properties in parent
                const parentStyle = getComputedStyle(zendeskBody);
                const parentBg = parentStyle.getPropertyValue('background-color');
                
                if (parentBg) {
                    const rgb = parentBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
                    if (rgb) {
                        const [r, g, b] = rgb.slice(1).map(Number);
                        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
                        return brightness < 128 ? 'dark' : 'light';
                    }
                }
            }
        } catch (error) {
            // Cross-origin restrictions might prevent access
            console.log('⚠️ Could not access parent page due to CORS:', error.message);
        }
        
        return null;
    }

    /**
     * Apply theme-specific styling
     */
    applyTheme(theme) {
        console.log(`🎨 Applying ${theme} theme`);
        
        // Remove existing theme classes
        document.body.classList.remove('theme-light', 'theme-dark');
        
        // Add new theme class
        document.body.classList.add(`theme-${theme}`);
        
        // Set CSS custom properties for theme
        const root = document.documentElement;
        
        if (theme === 'dark') {
            root.style.setProperty('--app-bg', '#1a1a1a');
            root.style.setProperty('--app-surface', '#2d2d2d');
            root.style.setProperty('--app-text', '#ffffff');
            root.style.setProperty('--app-text-secondary', '#b3b3b3');
            root.style.setProperty('--app-border', '#404040');
            root.style.setProperty('--app-primary', '#4a9eff');
            root.style.setProperty('--app-success', '#4ade80');
            root.style.setProperty('--app-warning', '#fbbf24');
            root.style.setProperty('--app-error', '#f87171');
            root.style.setProperty('--app-shadow', '0 4px 6px -1px rgba(0, 0, 0, 0.3)');
        } else {
            root.style.setProperty('--app-bg', '#ffffff');
            root.style.setProperty('--app-surface', '#f8f9fa');
            root.style.setProperty('--app-text', '#1a1a1a');
            root.style.setProperty('--app-text-secondary', '#6b7280');
            root.style.setProperty('--app-border', '#e5e7eb');
            root.style.setProperty('--app-primary', '#3b82f6');
            root.style.setProperty('--app-success', '#10b981');
            root.style.setProperty('--app-warning', '#f59e0b');
            root.style.setProperty('--app-error', '#ef4444');
            root.style.setProperty('--app-shadow', '0 4px 6px -1px rgba(0, 0, 0, 0.1)');
        }
        
        // Store theme preference
        this.currentTheme = theme;
        localStorage.setItem('veriflow-theme', theme);
        
        // Dispatch custom event for other components to listen to
        document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme } }));
    }

    /**
     * Listen for theme changes from Zendesk
     */
    setupThemeListener() {
        if (!this.client) return;
        
        // Listen for theme changes (if Zendesk supports it)
        try {
            this.client.on('app.activated', async () => {
                // Re-check theme when app is activated
                await this.detectAndApplyTheme();
            });
            
            // Listen for any context changes that might indicate theme change
            this.client.on('context', async (context) => {
                if (context && context.theme && context.theme !== this.currentTheme) {
                    console.log('🎨 Theme changed detected from context:', context.theme);
                    this.applyTheme(context.theme);
                }
            });
            
        } catch (error) {
            console.log('⚠️ Could not set up theme listener:', error.message);
        }
    }

    /**
     * Manual theme toggle for testing
     */
    toggleTheme() {
        const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        console.log(`🎨 Manually toggling theme to: ${newTheme}`);
        this.applyTheme(newTheme);
        
        // Update the toggle button icon
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.innerHTML = newTheme === 'dark' ? '☀️' : '🌙';
            themeToggle.title = `Switch to ${newTheme === 'dark' ? 'Light' : 'Dark'} Theme`;
        }
    }

    /**
     * Initialize theme from localStorage
     */
    initializeThemeFromStorage() {
        try {
            const savedTheme = localStorage.getItem('veriflow-theme');
            if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
                this.currentTheme = savedTheme;
                console.log(`🎨 Theme restored from storage: ${savedTheme}`);
                
                // Apply the theme immediately
                this.applyTheme(savedTheme);
                
                // Update the toggle button icon if it exists
                const themeToggle = document.getElementById('themeToggle');
                if (themeToggle) {
                    themeToggle.innerHTML = savedTheme === 'dark' ? '☀️' : '🌙';
                    themeToggle.title = `Switch to ${savedTheme === 'dark' ? 'Light' : 'Dark'} Theme`;
                }
            }
        } catch (error) {
            console.log('⚠️ Could not restore theme from storage:', error.message);
        }
    }
}

// Add CSS animation for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(style);

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('🔧 DOM loaded, initializing VeriFlow app...');
    window.veriflowApp = new VeriFlowZendeskApp();
});

// Also try to initialize if DOM is already loaded
if (document.readyState === 'loading') {
    console.log('🔧 DOM still loading, waiting for DOMContentLoaded...');
} else {
    console.log('🔧 DOM already loaded, initializing immediately...');
    window.veriflowApp = new VeriFlowZendeskApp();
}
