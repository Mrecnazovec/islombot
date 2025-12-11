import { Context } from 'telegraf';

export type RegistrationStep = 'firstName' | 'lastName' | 'phone' | 'city' | null;
export type Flow = 'registration' | 'code' | 'admin_create_draw' | 'admin_run_draw' | null;

export interface SessionData {
  flow: Flow;
  registration: {
    step: RegistrationStep;
    data: Partial<{
      firstName: string;
      lastName: string | null;
      phone: string;
      city: string | null;
    }>;
  };
}

export type BotContext = Context & { session: SessionData };
