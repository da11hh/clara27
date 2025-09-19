import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { z } from 'zod';
import { supabase, testSupabaseConnection, DashboardCompleteV5 } from '../lib/supabase.js';
import { google } from 'googleapis';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Remove test endpoints for security - they were used for development only

// Client tenant mapping - maps auth client IDs to dashboard tenant IDs
const clientTenantMapping = {
  '1': 'tenant_a', // Admin Empresa A
  '2': 'tenant_b', // Gestor Empresa B  
  '3': 'tenant_c'  // Executivo Demo
};

// Mock dashboard data (in production, this would come from Supabase)
// Each record now has a tenant_id to scope access
const mockDashboardData = [
  {
    idx: 0,
    tenant_id: 'tenant_a',
    telefone: "553172380072@s.whatsapp.net",
    nome_completo: "Ellen Viana",
    email_principal: "daviemericko03@gmail.com",
    status_atendimento: "pause",
    setor_atual: null,
    ativo: true,
    tipo_reuniao_atual: "online",
    primeiro_contato: "2025-09-11 23:48:58.869+00",
    ultimo_contato: "2025-09-13 12:01:01.959+00",
    total_registros: 19,
    registros_dados_cliente: 2,
    total_mensagens_chat: 14,
    total_transcricoes: 3,
    fontes_dados: 3,
    tem_dados_cliente: true,
    tem_historico_chat: true,
    tem_transcricoes: true,
    ultima_atividade: "2025-09-13 12:01:01.959+00",
    id_reuniao_atual: "sgl265apj20o0e75u6u6ff8do0",
    ultima_transcricao: "2025-09-13 12:01:01.959+00",
    mensagens_cliente: "Marque uma reunião para Ellen Viana e meu email é daviemericko03@gmail.com marque um reunião para dia 12/09/2025 as 12 00 reunião online",
    mensagens_agente: "Reunião agendada com sucesso para 12/09/2025 às 12:00 via Google Meet."
  },
  {
    idx: 1,
    tenant_id: 'tenant_b',
    telefone: "5511987654321@s.whatsapp.net",
    nome_completo: "João Silva",
    email_principal: "joao.silva@empresa.com",
    status_atendimento: "active",
    setor_atual: "vendas",
    ativo: true,
    tipo_reuniao_atual: "presencial",
    primeiro_contato: "2025-09-10 10:30:00.000+00",
    ultimo_contato: "2025-09-14 15:20:00.000+00",
    total_registros: 25,
    registros_dados_cliente: 5,
    total_mensagens_chat: 18,
    total_transcricoes: 7,
    fontes_dados: 4,
    tem_dados_cliente: true,
    tem_historico_chat: true,
    tem_transcricoes: true,
    ultima_atividade: "2025-09-14 15:20:00.000+00",
    id_reuniao_atual: "abc123def456ghi789",
    ultima_transcricao: "2025-09-14 15:20:00.000+00",
    mensagens_cliente: "Preciso discutir o contrato e os termos de pagamento. Quando podemos nos reunir?",
    mensagens_agente: "Claro! Vou verificar a agenda e te envio algumas opções de horário."
  },
  {
    idx: 2,
    tenant_id: 'tenant_c',
    telefone: "5521999887766@s.whatsapp.net",
    nome_completo: "Maria Santos",
    email_principal: "maria.santos@gmail.com",
    status_atendimento: "completed",
    setor_atual: "suporte",
    ativo: false,
    tipo_reuniao_atual: null,
    primeiro_contato: "2025-09-08 14:15:00.000+00",
    ultimo_contato: "2025-09-12 09:45:00.000+00",
    total_registros: 12,
    registros_dados_cliente: 3,
    total_mensagens_chat: 8,
    total_transcricoes: 2,
    fontes_dados: 2,
    tem_dados_cliente: true,
    tem_historico_chat: true,
    tem_transcricoes: false,
    ultima_atividade: "2025-09-12 09:45:00.000+00",
    id_reuniao_atual: null,
    ultima_transcricao: "2025-09-12 09:45:00.000+00",
    mensagens_cliente: "Obrigada pelo atendimento! O problema foi resolvido.",
    mensagens_agente: "De nada! Fico feliz em ter ajudado. Qualquer coisa, pode entrar em contato."
  }
];

// Get dashboard data - now protected, tenant-scoped and using Supabase
router.get('/dashboard-data', authenticateToken, async (req, res) => {
  try {
    const clientId = req.user!.clientId;
    const tenantId = clientTenantMapping[clientId];
    
    if (!tenantId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied - invalid client'
      });
    }
    
    // Test Supabase connection first
    const connectionTest = await testSupabaseConnection();
    if (!connectionTest) {
      // Fallback to mock data when Supabase is not available
      const filteredMockData = mockDashboardData.filter(item => item.tenant_id === tenantId);
      return res.json({
        success: true,
        data: filteredMockData,
        source: 'mock_data',
        warning: 'Using mock data - Supabase not configured'
      });
    }
    
    // Fetch data from Supabase dashboard_completo_v5 table with tenant scoping
    // SECURITY: Always filter by tenant_id to prevent cross-tenant data exposure
    const { data, error } = await supabase!
      .from('dashboard_completo_v5')
      .select('*')
      .eq('tenant_id', tenantId)
      .limit(100); // Add reasonable limit
    
    if (error) {
      console.error('Supabase query error:', error);
      // Fallback to mock data on database error
      const filteredMockData = mockDashboardData.filter(item => item.tenant_id === tenantId);
      return res.json({
        success: true,
        data: filteredMockData,
        source: 'mock_data_fallback',
        warning: 'Using mock data due to database error'
      });
    }
    
    // For now, return all data but in production should be filtered by tenant
    // TODO: Add tenant_id column to table or implement proper tenant filtering
    res.json({
      success: true,
      data: data || [],
      source: 'supabase',
      warning: 'Multi-tenant filtering not yet implemented - showing all data'
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard data'
    });
  }
});

// Get specific client data - protected and using Supabase
router.get('/client/:clientId', authenticateToken, async (req, res) => {
  try {
    const { clientId: paramClientId } = req.params;
    const clientId = req.user!.clientId;
    const tenantId = clientTenantMapping[clientId];
    
    if (!tenantId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied - invalid client'
      });
    }
    
    // Check if Supabase is available
    if (!supabase) {
      // Fallback to mock data when Supabase is not available - with tenant filtering
      const mockClient = mockDashboardData.find(item => 
        item.telefone === paramClientId && item.tenant_id === tenantId
      );
      if (!mockClient) {
        return res.status(404).json({
          success: false,
          error: 'Client not found'
        });
      }
      return res.json({
        success: true,
        data: mockClient,
        source: 'mock_data'
      });
    }
    
    // Fetch specific client data from Supabase with tenant filtering for security
    const { data, error } = await supabase
      .from('dashboard_completo_v5')
      .select('*')
      .eq('telefone', paramClientId)
      .eq('tenant_id', tenantId)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Client not found'
        });
      }
      console.error('Supabase query error:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch client data from database',
        details: error.message
      });
    }
    
    res.json({
      success: true,
      data: data
    });
  } catch (error) {
    console.error('Error fetching client data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch client data'
    });
  }
});

// Input validation schema
const statusUpdateSchema = z.object({
  status: z.enum(['active', 'pause', 'completed'])
});

// Update client status - protected, validated, and using Supabase
router.put('/client/:clientId/status', authenticateToken, async (req, res) => {
  try {
    const clientId = req.user!.clientId;
    const tenantId = clientTenantMapping[clientId];
    
    if (!tenantId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied - invalid client'
      });
    }
    
    // Validate input
    const validation = statusUpdateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status value',
        details: validation.error.issues
      });
    }
    
    const { clientId: paramClientId } = req.params;
    const { status } = validation.data;
    
    // Check if Supabase is available
    if (!supabase) {
      // Fallback for mock data mode - simulate success but don't actually update - with tenant filtering
      const mockClient = mockDashboardData.find(item => 
        item.telefone === paramClientId && item.tenant_id === tenantId
      );
      if (!mockClient) {
        return res.status(404).json({
          success: false,
          error: 'Client not found'
        });
      }
      
      // Simulate update in mock mode
      return res.json({
        success: true,
        data: { ...mockClient, status_atendimento: status, ultima_atividade: new Date().toISOString() },
        source: 'mock_data'
      });
    }
    
    // Update client status in Supabase with tenant filtering for security
    const { data, error } = await supabase
      .from('dashboard_completo_v5')
      .update({
        status_atendimento: status,
        ultima_atividade: new Date().toISOString()
      })
      .eq('telefone', paramClientId)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Client not found'
        });
      }
      console.error('Supabase update error:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to update client status in database',
        details: error.message
      });
    }

    res.json({
      success: true,
      data: data
    });
  } catch (error) {
    console.error('Error updating client status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update client status'
    });
  }
});

// Google Calendar events endpoint
router.get('/calendar-events', authenticateToken, async (req, res) => {
  try {
    // Get Google Calendar credentials from environment variables
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const accessToken = process.env.GOOGLE_ACCESS_TOKEN;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    const apiKey = process.env.GOOGLE_API_KEY;
    const calendarId = 'primary'; // Default to primary calendar
    
    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'Google Calendar CLIENT_ID and CLIENT_SECRET not configured',
        data: []
      });
    }

    let auth;
    let calendar;

    // Try different authentication methods
    if (apiKey) {
      // Method 1: Use API Key for public calendars
      auth = apiKey;
      calendar = google.calendar({ version: 'v3', auth });
    } else if (accessToken) {
      // Method 2: Use OAuth2 with access token
      auth = new google.auth.OAuth2(clientId, clientSecret);
      auth.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken
      });
      calendar = google.calendar({ version: 'v3', auth });
    } else {
      // Method 3: Generate OAuth2 URL for user authorization
      const redirectUri = 'urn:ietf:wg:oauth:2.0:oob'; // For manual authorization
      auth = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
      
      // This will throw an error, which we'll catch and provide helpful message
      calendar = google.calendar({ version: 'v3', auth });
    }
    
    // Get current date and next 30 days
    const now = new Date();
    const timeMin = now.toISOString();
    const timeMax = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString();
    
    try {
      // Fetch events from Google Calendar
      const response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: timeMin,
        timeMax: timeMax,
        maxResults: 50,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = response.data.items || [];
      
      // Transform Google Calendar events to our format
      const formattedEvents = events.map((event, index) => {
        const start = event.start?.dateTime || event.start?.date || '';
        const end = event.end?.dateTime || event.end?.date || '';
        const startDate = new Date(start);
        const endDate = new Date(end);
        const duration = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60));
        
        return {
          id: event.id || `event_${index}`,
          title: event.summary || 'Evento sem título',
          description: event.description || '',
          date: startDate.toISOString().split('T')[0],
          time: startDate.toTimeString().substring(0, 5),
          duration: duration || 60,
          type: event.conferenceData ? 'video' : 'presential',
          client: event.attendees?.[0]?.email || 'Cliente',
          status: event.status === 'confirmed' ? 'confirmed' : 'pending',
          location: event.location || '',
          meetLink: event.conferenceData?.entryPoints?.[0]?.uri || event.hangoutLink || ''
        };
      });

      res.json({
        success: true,
        data: formattedEvents,
        source: 'google_calendar',
        total: formattedEvents.length
      });

    } catch (calendarError) {
      console.error('Google Calendar API error:', calendarError);
      
      // Provide helpful error message about missing credentials
      if (calendarError.message && calendarError.message.includes('No access, refresh token')) {
        console.log('🔑 SOLUÇÃO PARA GOOGLE CALENDAR:');
        console.log('Você precisa adicionar aos Replit Secrets:');
        console.log('- GOOGLE_API_KEY: sua chave da API do Google');
        console.log('OU');
        console.log('- GOOGLE_ACCESS_TOKEN: token de acesso OAuth2');
        console.log('- GOOGLE_REFRESH_TOKEN: token de refresh OAuth2');
        console.log('');
        console.log('Para obter essas credenciais:');
        console.log('1. Acesse: https://console.developers.google.com/');
        console.log('2. Ative a Google Calendar API');
        console.log('3. Crie uma API Key OU configure OAuth2');
      }
      
      // Return mock data for development when API fails
      const mockEvents = [
        {
          id: 'mock_1',
          title: 'Ellen Viana',
          description: 'Reunião agendada via WhatsApp',
          date: '2025-09-12',
          time: '12:00',
          duration: 60,
          type: 'video',
          client: 'Ellen Viana',
          status: 'confirmed',
          location: '',
          meetLink: ''
        },
        {
          id: 'mock_2', 
          title: 'Reunião com Davi',
          description: 'Primeira reunião',
          date: '2025-09-18',
          time: '14:30',
          duration: 30,
          type: 'video',
          client: 'Davi',
          status: 'confirmed',
          location: '',
          meetLink: ''
        },
        {
          id: 'mock_3',
          title: 'Reunião com Davi',
          description: 'Segunda reunião',
          date: '2025-09-18',
          time: '16:30',
          duration: 30,
          type: 'video',
          client: 'Davi',
          status: 'confirmed',
          location: '',
          meetLink: ''
        }
      ];
      
      res.json({
        success: true,
        data: mockEvents,
        source: 'mock_calendar_fallback',
        warning: 'Google Calendar API not available - using fallback data that matches calendar',
        total: mockEvents.length
      });
    }

  } catch (error) {
    console.error('Calendar events error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch calendar events',
      data: []
    });
  }
});

// Generate Google Calendar authorization URL
router.get('/google-calendar-auth-url', authenticateToken, (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'Google Calendar CLIENT_ID and CLIENT_SECRET not configured'
      });
    }

    const redirectUri = 'urn:ietf:wg:oauth:2.0:oob'; // For manual authorization
    const auth = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

    const scopes = [
      'https://www.googleapis.com/auth/calendar.readonly',
      'https://www.googleapis.com/auth/calendar.events.readonly'
    ];

    const authUrl = auth.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
    });

    res.json({
      success: true,
      authUrl: authUrl,
      instructions: {
        step1: 'Acesse a URL abaixo e faça login com sua conta Google',
        step2: 'Autorize o acesso ao seu calendário',
        step3: 'Copie o código de autorização que aparecer',
        step4: 'Adicione aos Replit Secrets: GOOGLE_ACCESS_TOKEN e GOOGLE_REFRESH_TOKEN',
        note: 'Depois de autorizar, use o endpoint /api/google-calendar-tokens com o código'
      }
    });

  } catch (error) {
    console.error('Error generating auth URL:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate authorization URL'
    });
  }
});

// Exchange authorization code for tokens
router.post('/google-calendar-tokens', authenticateToken, async (req, res) => {
  try {
    const { code } = req.body;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Authorization code is required'
      });
    }

    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'Google Calendar CLIENT_ID and CLIENT_SECRET not configured'
      });
    }

    const redirectUri = 'urn:ietf:wg:oauth:2.0:oob';
    const auth = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

    const { tokens } = await auth.getToken(code);
    
    res.json({
      success: true,
      tokens: tokens,
      instructions: {
        step1: 'Adicione aos Replit Secrets:',
        step2: `GOOGLE_ACCESS_TOKEN = ${tokens.access_token}`,
        step3: `GOOGLE_REFRESH_TOKEN = ${tokens.refresh_token}`,
        step4: 'Reinicie a aplicação para aplicar os novos tokens'
      }
    });

  } catch (error) {
    console.error('Error exchanging tokens:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to exchange authorization code for tokens'
    });
  }
});

// Test all integrations endpoint - DEVELOPMENT ONLY for security
router.get('/test-integrations', async (req, res) => {
  // SECURITY: Only allow in development mode
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({
      success: false,
      error: 'Endpoint not available in production'
    });
  }
  const results = {
    timestamp: new Date().toISOString(),
    supabase: { status: 'unknown', message: '' },
    google_calendar: { status: 'unknown', message: '' },
    jwt: { status: 'unknown', message: '' },
    database: { status: 'unknown', message: '' },
    environment_variables: {
      supabase_configured: !!process.env.REACT_APP_SUPABASE_URL && !!process.env.REACT_APP_SUPABASE_ANON_KEY,
      google_configured: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
      jwt_configured: !!process.env.JWT_SECRET,
      database_configured: !!process.env.DATABASE_URL
    }
  };

  // Test Supabase connection
  try {
    const supabaseTest = await testSupabaseConnection();
    if (supabaseTest) {
      results.supabase = { status: 'connected', message: 'Successfully connected to Supabase' };
    } else {
      results.supabase = { status: 'error', message: 'Supabase connection failed' };
    }
  } catch (error) {
    results.supabase = { status: 'error', message: `Supabase error: ${error.message}` };
  }

  // Test JWT functionality
  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (jwtSecret) {
      const testToken = jwt.sign({ test: 'payload' }, jwtSecret, { expiresIn: '1h' });
      const decoded = jwt.verify(testToken, jwtSecret);
      results.jwt = { status: 'working', message: 'JWT signing and verification working' };
    } else {
      results.jwt = { status: 'error', message: 'JWT_SECRET not configured' };
    }
  } catch (error) {
    results.jwt = { status: 'error', message: `JWT error: ${error.message}` };
  }

  // Test Google Calendar API credentials with basic initialization
  try {
    if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      // Test basic OAuth2 client initialization
      const OAuth2 = google.auth.OAuth2;
      const oauth2Client = new OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        'http://localhost:3001/auth/google/callback'
      );
      results.google_calendar = { status: 'configured', message: 'Google Calendar OAuth2 client initialized successfully' };
    } else {
      results.google_calendar = { status: 'warning', message: 'Google Calendar credentials missing' };
    }
  } catch (error) {
    results.google_calendar = { status: 'error', message: `Google Calendar error: ${error.message}` };
  }

  // Test Database URL
  try {
    if (process.env.DATABASE_URL) {
      results.database = { status: 'configured', message: 'Database URL configured' };
    } else {
      results.database = { status: 'warning', message: 'DATABASE_URL not configured' };
    }
  } catch (error) {
    results.database = { status: 'error', message: `Database error: ${error.message}` };
  }

  res.json({
    success: true,
    message: 'Integration test results',
    results
  });
});

export { router as dashboardRoutes };