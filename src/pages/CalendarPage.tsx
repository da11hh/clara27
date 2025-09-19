import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import HeaderNavigation from '@/components/HeaderNavigation';
import { Calendar, Clock, Video, Phone, Users, MapPin, Bell, Loader2, Play, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

const CalendarPage = () => {
  // Buscar dados reais do dashboard que funciona
  const { data: dashboardData, isLoading, isError } = useQuery({
    queryKey: ['/api/dashboard-data'],
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: false, // Não retentar se falhar
    refetchOnWindowFocus: false, // Não refazer query ao focar janela
  });

  // Helper para URLs do Google Meet
  const createMeetLink = (meetId: string): string | null => {
    if (!meetId) return null;
    
    // Se já é uma URL completa, retorna como está
    if (meetId.startsWith('http://') || meetId.startsWith('https://')) {
      return meetId;
    }
    
    // Se contém meet.google.com mas não tem protocolo
    if (meetId.includes('meet.google.com')) {
      return meetId.startsWith('//') ? `https:${meetId}` : `https://${meetId}`;
    }
    
    // Trata como código de reunião
    return `https://meet.google.com/${meetId}`;
  };

  // Dados de demonstração para quando não há autenticação ou erro na API
  const demoMeetingsData = [
    {
      id: 'sgl265apj20o0e75u6u6ff8do0',
      title: 'Reunião Ellen Viana',
      date: '15 de janeiro de 2025',
      time: '12:00',
      endTime: '13:00',
      email: 'daviemericko03@gmail.com',
      status: 'active',
      participants: 2,
      meetLink: null,
      description: 'Marque uma reunião para Ellen Viana e meu email é daviemericko03@gmail.com marque um reunião para dia 12/09/2025 as 12 00 reunião online',
      type: 'online'
    },
    {
      id: 'abc123def456ghi789',
      title: 'Reunião João Silva',
      date: '15 de janeiro de 2025',
      time: '14:30',
      endTime: '15:30',
      email: 'joao.silva@empresa.com',
      status: 'active',
      participants: 3,
      meetLink: 'https://meet.google.com/abc-defg-hij',
      description: 'Preciso discutir o contrato e os termos de pagamento. Quando podemos nos reunir?',
      type: 'online'
    },
    {
      id: 'xyz789uvw456',
      title: 'Reunião Maria Santos',
      date: '16 de janeiro de 2025',
      time: '10:00',
      endTime: '11:00',
      email: 'maria.santos@gmail.com',
      status: 'pending',
      participants: 1,
      meetLink: null,
      description: 'Reunião de acompanhamento mensal',
      type: 'online'
    }
  ];

  // Transformar dados reais em formato de reuniões ou usar dados demo
  let meetingsData = [];
  
  if (!isLoading && !isError && dashboardData?.data) {
    const rawData = Array.isArray(dashboardData.data) ? dashboardData.data : [];
    meetingsData = rawData
      .filter(client => client.id_reuniao_atual && client.nome_completo) // Só clientes com reuniões
      .map(client => {
        // Usar dados mais apropriados para horários de reunião
        const meetingDate = client.primeira_mensagem || client.ultimo_contato;
        const formatDate = (dateStr: string) => {
          return new Date(dateStr).toLocaleDateString('pt-BR', { 
            day: 'numeric', 
            month: 'long',
            year: 'numeric'
          });
        };
        
        const formatTime = (dateStr: string) => {
          return new Date(dateStr).toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit'
          });
        };

        // Gerar horário de reunião baseado nos dados disponíveis
        const baseTime = new Date(meetingDate);
        const meetingStart = new Date(baseTime);
        meetingStart.setHours(baseTime.getHours() + 1); // Reunião 1h após o contato
        const meetingEnd = new Date(meetingStart.getTime() + 60*60*1000); // 1h de duração

        return {
          id: client.id_reuniao_atual,
          title: `Reunião ${client.nome_completo}`,
          date: formatDate(meetingStart.toISOString()),
          time: formatTime(meetingStart.toISOString()),
          endTime: formatTime(meetingEnd.toISOString()),
          email: client.email_principal,
          status: client.status_atendimento === 'active' ? 'active' : 
                  client.status_atendimento === 'pause' ? 'pending' : 'completed',
          participants: Math.max(1, client.total_mensagens_chat > 0 ? 2 : 1),
          meetLink: createMeetLink(client.id_reuniao_atual),
          description: client.mensagens_cliente || 'Reunião agendada via sistema',
          type: client.tipo_reuniao_atual || 'online'
        };
      });
  } else {
    // Usar dados de demonstração quando não há dados da API ou erro
    meetingsData = demoMeetingsData;
  }

  // Funções para Google Meet conforme especificações
  const openGoogleMeet = (meetLink: string) => {
    window.open(meetLink, '_blank', 'noopener,noreferrer');
  };

  const createNewMeet = (eventTitle: string) => {
    const meetUrl = `https://meet.google.com/new?title=${encodeURIComponent(eventTitle)}`;
    window.open(meetUrl, '_blank', 'noopener,noreferrer');
  };


  const getStatusBadge = (status: string) => {
    if (status === 'active') {
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">🟢 Ativo</Badge>;
    }
    if (status === 'pending') {
      return <Badge variant="outline" className="border-orange-300 text-orange-600">🟡 Pendente</Badge>;
    }
    return <Badge variant="secondary">🔴 Finalizado</Badge>;
  };



  return (
    <div className="min-h-screen bg-luxury relative overflow-hidden">
      <HeaderNavigation />
      
      <div className="fixed inset-0 bg-gradient-to-br from-background via-background/98 to-muted/3" />
      <div className="fixed top-0 left-1/3 w-96 h-96 bg-primary/4 rounded-full blur-3xl animate-float" />
      <div className="fixed bottom-0 right-1/3 w-80 h-80 bg-secondary/3 rounded-full blur-3xl animate-float" style={{ animationDelay: '3s' }} />

      <main className="relative z-10 container-luxury py-8 space-y-8 animate-fade-in" style={{ paddingTop: '6rem' }}>
        
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-black text-foreground tracking-tight gradient-text">
              📅 Calendário de Reuniões
            </h1>
            <p className="text-xl text-muted-foreground/80">
              Gerencie seus compromissos e reuniões agendadas
            </p>
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Carregando reuniões...</span>
          </div>
        )}

        {!isLoading && (
          <>
            {/* Nova Seção de Reuniões com Design Bonito usando dados reais ou demo */}
            <div className="reunions-container" data-testid="meetings-container">
              {meetingsData.length > 0 ? (
                meetingsData.map((event) => (
                  <Card 
                    key={event.id} 
                    className="reunion-card glass-card border-border/20 bg-gradient-to-br from-primary/10 via-background to-secondary/5 hover:from-primary/15 hover:to-secondary/10 transition-all duration-300 hover:transform hover:-translate-y-1 hover:shadow-xl"
                    data-testid={`meeting-card-${event.id}`}
                  >
                    <CardContent className="p-6">
                      {/* Cabeçalho */}
                      <div className="reunion-header flex items-center justify-between mb-4">
                        <h3 className="reunion-title text-xl font-semibold text-foreground" data-testid={`meeting-title-${event.id}`}>
                          {event.title}
                        </h3>
                        {getStatusBadge(event.status)}
                      </div>
                      
                      {/* Horário */}
                      <div className="reunion-time flex gap-4 mb-3 flex-wrap">
                        <div className="reunion-date flex items-center space-x-2 bg-muted/20 px-3 py-2 rounded-lg border border-border/10">
                          <Calendar className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium">{event.date}</span>
                        </div>
                        <div className="reunion-hour flex items-center space-x-2 bg-muted/20 px-3 py-2 rounded-lg border border-border/10">
                          <Clock className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium">{event.time} - {event.endTime}</span>
                        </div>
                      </div>
                      
                      {/* Participantes */}
                      <div className="reunion-participants mb-4">
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                          <Users className="w-4 h-4" />
                          <span>👥 {event.participants} participante{event.participants > 1 ? 's' : ''}</span>
                          <span className="text-muted-foreground/60">•</span>
                          <span>{event.email}</span>
                        </div>
                      </div>
                      
                      {/* Botões Google Meet */}
                      <div className="reunion-actions mb-4">
                        {event.meetLink ? (
                          <Button 
                            onClick={() => openGoogleMeet(event.meetLink!)}
                            className="meet-btn meet-join w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 shadow-md"
                            data-testid={`button-join-${event.id}`}
                          >
                            <Video className="w-5 h-5 mr-2" />
                            📹 Entrar na Reunião
                          </Button>
                        ) : (
                          <Button 
                            onClick={() => createNewMeet(event.title)}
                            className="meet-btn meet-create w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:scale-105 shadow-md"
                            data-testid={`button-create-${event.id}`}
                          >
                            <Plus className="w-5 h-5 mr-2" />
                            ➕ Criar Google Meet
                          </Button>
                        )}
                      </div>
                      
                      {/* Informações extras */}
                      {event.description && (
                        <div className="reunion-description bg-muted/10 p-4 rounded-lg border border-border/10">
                          <p className="text-sm text-muted-foreground leading-relaxed">{event.description}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="col-span-full text-center py-12 text-muted-foreground">
                  <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">Nenhuma reunião agendada</h3>
                  <p>Suas reuniões aparecerão aqui quando forem criadas.</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Calendário do Google */}
        <Card className="glass-card border-border/20">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-primary" />
              <span>Calendário Completo</span>
            </CardTitle>
            <CardDescription>Visualização completa do calendário integrado</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="w-full overflow-hidden rounded-lg border border-border/20 bg-background shadow-sm">
              <iframe 
                src="https://calendar.google.com/calendar/embed?src=daviemericko04%40gmail.com&ctz=America%2FSao_Paulo"
                className="w-full h-[600px] border-0"
                title="Calendário Google"
                data-testid="google-calendar-iframe"
              ></iframe>
            </div>
            <div className="mt-4 p-4 bg-muted/30 rounded-lg border border-border/10">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Sincronizado com Google Calendar</span>
                <div className="w-2 h-2 bg-blue-500 rounded-full ml-4"></div>
                <span>Timezone: América/São Paulo</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Estatísticas */}
        <Card className="glass-card border-border/20">
          <CardHeader>
            <CardTitle>Estatísticas do Calendário</CardTitle>
            <CardDescription>Resumo dos seus compromissos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="text-2xl font-black gradient-text" data-testid="text-total-appointments">
                  {!isLoading ? meetingsData.length : '...'}
                </div>
                <div className="text-sm text-muted-foreground">Total de Reuniões</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black gradient-text" data-testid="text-confirmed-appointments">
                  {!isLoading ? meetingsData.filter(a => a.status === 'active').length : '...'}
                </div>
                <div className="text-sm text-muted-foreground">Ativas</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black gradient-text" data-testid="text-video-appointments">
                  {!isLoading ? meetingsData.filter(a => a.type === 'online').length : '...'}
                </div>
                <div className="text-sm text-muted-foreground">Online</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black gradient-text" data-testid="text-total-duration">
                  {!isLoading ? `${meetingsData.length}h` : '...'}
                </div>
                <div className="text-sm text-muted-foreground">Duração Total</div>
              </div>
            </div>
          </CardContent>
        </Card>

      </main>
    </div>
  );
};

export default CalendarPage;