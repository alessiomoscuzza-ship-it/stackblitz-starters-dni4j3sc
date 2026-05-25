import { supabase } from '../../services/authService';
import type { DesignAssist, DesignAssistInputs, BatteryData } from '../types';

export function getDefaultBatteryData(): BatteryData {
  return {
    present: false,
    coupling: 'DC-HV',
    capacity_kWh: 10,
    V_nom_V: 400,
    V_min_V: 350,
    V_max_V: 480,
    I_charge_max_A: 25,
    I_discharge_max_A: 25,
    DOD_percent: 90,
    efficiency_roundtrip_percent: 95,
  };
}

export const designAssistService = {
  async createDesignAssist(
    projectId: string,
    inputs: DesignAssistInputs
  ): Promise<DesignAssist | null> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('design_assist')
        .insert({
          project_id: projectId,
          user_id: user.id,
          version: '1.0.0',
          inputs,
          results: {},
          diagram: {},
          cable_sizing: {},
        })
        .select()
        .single();

      if (error) throw error;
      return data as DesignAssist;
    } catch (error) {
      console.error('Error creating design assist:', error);
      return null;
    }
  },

  async getDesignAssistByProject(projectId: string): Promise<DesignAssist | null> {
    try {
      const { data, error } = await supabase
        .from('design_assist')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as DesignAssist | null;
    } catch (error) {
      console.error('Error fetching design assist:', error);
      return null;
    }
  },

  async updateDesignAssist(
    id: string,
    updates: Partial<Omit<DesignAssist, 'id' | 'project_id' | 'user_id' | 'created_at' | 'updated_at'>>
  ): Promise<DesignAssist | null> {
    try {
      const { data, error } = await supabase
        .from('design_assist')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data as DesignAssist;
    } catch (error) {
      console.error('Error updating design assist:', error);
      return null;
    }
  },

  async deleteDesignAssist(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from('design_assist').delete().eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting design assist:', error);
      return false;
    }
  },

  async getAllDesignAssistsForUser(): Promise<DesignAssist[]> {
    try {
      const { data, error } = await supabase
        .from('design_assist')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as DesignAssist[]) || [];
    } catch (error) {
      console.error('Error fetching user design assists:', error);
      return [];
    }
  },
};
