import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Send, Bot, User } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { SectionNavigation } from './SectionNavigation';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: 'Hello, doctor. I\'m here because I\'m not feeling well. How can I help you today?',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [conversationId, setConversationId] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [patientInfo, setPatientInfo] = useState({
    name: 'John Smith',
    age: 58,
    gender: 'Male',
    chiefComplaint: 'Chest pain'
  });

  useEffect(() => {
    // Fetch random patient on component mount AND when conversationId changes (new session)
    const fetchRandomPatient = async () => {
      try {
        const result = await api.getRandomPatient();
        if (result.data && result.data.patient) {
          const patient = result.data.patient;
          setPatientInfo({
            name: patient.name || 'John Smith',
            age: patient.age || 58,
            gender: patient.gender || 'Male',
            chiefComplaint: patient.chief_complaint || 'Chest pain'
          });
        }
      } catch (error) {
        console.error('Failed to fetch random patient:', error);
        // Keep default values on error
      }
    };

    fetchRandomPatient();
  }, [conversationId]); // Regenerate patient when conversationId changes (new session)

  const handleSend = async () => {
    if (!inputValue.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const currentInput = inputValue;
    setInputValue('');
    setLoading(true);

    try {
      const result = await api.chat(currentInput, conversationId);
      if (result.data) {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
          text: result.data.response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
        if (result.data.conversation_id) {
          setConversationId(result.data.conversation_id);
        }
      } else {
        toast.error(result.error || 'Failed to get response');
      }
    } catch (error) {
      toast.error('Error sending message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
        <SectionNavigation className="mb-4 sm:mb-6" />
        
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
          <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">AI Patient Simulator</h1>
          <p className="text-sm sm:text-base text-slate-600">
            Practice patient interviews and diagnosis with AI-powered virtual patients. Ask questions to gather history, symptoms, and information to make your diagnosis.
          </p>
          <div className="mt-3 p-3 bg-cyan-50 rounded-lg border border-cyan-200">
            <p className="text-sm text-cyan-800">
              <strong>Note:</strong> This is a patient simulator for educational purposes. The AI acts as a virtual patient - ask questions as you would in a real clinical interview.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Patient Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-slate-500 mb-1">Name</div>
                <div className="text-slate-900">{patientInfo.name}</div>
              </div>
              <div>
                <div className="text-sm text-slate-500 mb-1">Age</div>
                <div className="text-slate-900">{patientInfo.age} years</div>
              </div>
              <div>
                <div className="text-sm text-slate-500 mb-1">Gender</div>
                <div className="text-slate-900">{patientInfo.gender}</div>
              </div>
              <div>
                <div className="text-sm text-slate-500 mb-1">Chief Complaint</div>
                <div className="text-slate-900">{patientInfo.chiefComplaint}</div>
              </div>
              <div className="pt-4 border-t">
                <div className="text-sm text-slate-500 mb-2">Suggested Questions</div>
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start text-xs h-auto py-2"
                    onClick={() => setInputValue('When did the pain start?')}
                  >
                    When did the pain start?
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start text-xs h-auto py-2"
                    onClick={() => setInputValue('Do you have any medical history?')}
                  >
                    Medical history?
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full justify-start text-xs h-auto py-2"
                    onClick={() => setInputValue('Rate your pain from 1-10')}
                  >
                    Rate your pain
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 flex flex-col h-[500px] sm:h-[600px]">
            <CardHeader>
              <CardTitle>Conversation</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              <ScrollArea className="flex-1 px-6">
                <div className="space-y-4 pb-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-3 ${
                        message.sender === 'user' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <Avatar className="w-8 h-8 flex-shrink-0">
                        <AvatarFallback
                          className={
                            message.sender === 'ai'
                              ? 'bg-cyan-600 text-white'
                              : 'bg-slate-600 text-white'
                          }
                        >
                          {message.sender === 'ai' ? (
                            <Bot className="w-4 h-4" />
                          ) : (
                            <User className="w-4 h-4" />
                          )}
                        </AvatarFallback>
                      </Avatar>
                      <div
                        className={`flex-1 max-w-md rounded-lg p-3 ${
                          message.sender === 'ai'
                            ? 'bg-slate-100 text-slate-900'
                            : 'bg-cyan-600 text-white'
                        }`}
                      >
                        <p className="text-sm">{message.text}</p>
                        <div
                          className={`text-xs mt-1 ${
                            message.sender === 'ai'
                              ? 'text-slate-500'
                              : 'text-cyan-100'
                          }`}
                        >
                          {message.timestamp.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type your question..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    disabled={loading}
                  />
                  <Button 
                    onClick={handleSend}
                    className="bg-cyan-600 hover:bg-cyan-700"
                    disabled={loading}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
