import { supabase } from './authService';
import type { ScenarioInput, CalculationResult } from '../types';

export interface Quote {
  id: string;
  user_id: string;
  title: string;
  customer_name: string;
  customer_id?: string | null;
  input_data: ScenarioInput;
  result_data: CalculationResult | null;
  status: 'draft' | 'completed' | 'archived';
  created_at: string;
  updated_at: string;
  notes: string | null;
  installation_details: import('../types').InstallationItem[];

  // Project Type
  project_type?: 'ritiro' | 'cessione';
  sale_price_per_kwh?: number | null;
  incentive_per_kwh?: number | null;

  // Numerazione e Stato
  quote_number?: string;
  quote_status?: 'draft' | 'sent' | 'accepted' | 'expired';
  validity_days?: number;
  issue_date?: string;
  expiry_date?: string;

  // Identità Visiva
  custom_logo_url?: string;
  show_company_logo?: boolean;

  // Riepilogo Impianto
  site_summary?: import('../types').SiteSummary;
  show_site_summary?: boolean;

  // Calcoli Economici
  global_discount_type?: 'percentage' | 'fixed';
  global_discount_value?: number;
  profit_margin_percentage?: number;
  vat_rate?: number;
  subtotal?: number;
  vat_amount?: number;
  total_amount?: number;

  // Condizioni Generali
  terms_and_conditions?: import('../types').TermsClause[];
  payment_terms?: string;
  delivery_terms?: string;
  warranties?: string;
  exclusions?: string;

  // Versioning
  quote_version?: number;
  parent_quote_id?: string;

  // Note e Allegati
  internal_notes?: string;
  customer_notes?: string;
  executive_summary?: string;
  attachments?: import('../types').QuoteAttachment[];
}

export interface SharedQuote {
  id: string;
  quote_id: string;
  shared_by: string;
  shared_with: string;
  can_edit: boolean;
  shared_at: string;
}

export const quotesService = {
  async createQuote(quote: {
    title: string;
    customer_name: string;
    customer_id?: string;
    input_data: ScenarioInput;
    result_data?: CalculationResult | null;
    status?: 'draft' | 'completed' | 'archived';
    notes?: string;
    installation_details?: import('../types').InstallationItem[];
  }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('quotes')
      .insert({
        user_id: user.id,
        title: quote.title,
        customer_name: quote.customer_name,
        customer_id: quote.customer_id || null,
        input_data: quote.input_data,
        result_data: quote.result_data || null,
        status: quote.status || 'draft',
        notes: quote.notes || null,
        installation_details: quote.installation_details || [],
        project_type: quote.input_data.projectType || 'ritiro',
        sale_price_per_kwh: quote.input_data.salePricePerKwh || null,
        incentive_per_kwh: quote.input_data.incentivePerKwh || null,
      })
      .select()
      .single();

    if (error) throw error;
    return data as Quote;
  },

  /**
   * Smart update: NEVER sends result_data: null to avoid overwriting existing results
   * Only includes result_data in the payload if it's defined and not null
   */
  async updateQuote(quoteId: string, updates: Partial<Quote>) {
    // Build smart payload: exclude result_data if null/undefined
    const payload: any = { ...updates };

    // CRITICAL: If result_data is null or undefined, remove it from payload
    // This prevents overwriting existing results in the database
    if (payload.result_data === null || payload.result_data === undefined) {
      delete payload.result_data;
    } else {
      // If we're including result_data, set status to completed
      payload.status = 'completed';
    }

    // Sync project_type and pricing fields from input_data if present
    if (payload.input_data) {
      payload.project_type = payload.input_data.projectType || 'ritiro';
      payload.sale_price_per_kwh = payload.input_data.salePricePerKwh || null;
      payload.incentive_per_kwh = payload.input_data.incentivePerKwh || null;
    }

    const { data, error } = await supabase
      .from('quotes')
      .update(payload)
      .eq('id', quoteId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data as Quote;
  },

  async deleteQuote(quoteId: string) {
    const { error } = await supabase
      .from('quotes')
      .delete()
      .eq('id', quoteId);

    if (error) throw error;
  },

  async getQuote(quoteId: string): Promise<Quote | null> {
    const { data, error } = await supabase
      .from('quotes')
      .select('*')
      .eq('id', quoteId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getById(quoteId: string): Promise<Quote | null> {
    return this.getQuote(quoteId);
  },

  async getUserQuotes(status?: 'draft' | 'completed' | 'archived'): Promise<Quote[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    let query = supabase
      .from('quotes')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  async getSharedQuotes(): Promise<Quote[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('quotes')
      .select(`
        *,
        shared_quotes!inner(can_edit)
      `)
      .eq('shared_quotes.shared_with', user.id)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async shareQuote(quoteId: string, shareWithEmail: string, canEdit: boolean = false) {
    const { data: targetUser, error: userError } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', shareWithEmail)
      .maybeSingle();

    if (userError) throw userError;
    if (!targetUser) throw new Error('User not found');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('shared_quotes')
      .insert({
        quote_id: quoteId,
        shared_by: user.id,
        shared_with: targetUser.id,
        can_edit: canEdit,
      })
      .select()
      .single();

    if (error) throw error;
    return data as SharedQuote;
  },

  async unshareQuote(shareId: string) {
    const { error } = await supabase
      .from('shared_quotes')
      .delete()
      .eq('id', shareId);

    if (error) throw error;
  },

  async getQuoteShares(quoteId: string): Promise<SharedQuote[]> {
    const { data, error } = await supabase
      .from('shared_quotes')
      .select('*')
      .eq('quote_id', quoteId);

    if (error) throw error;
    return data || [];
  },
};
