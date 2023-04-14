import { createClient } from '@supabase/supabase-js';
import ENV from '@config/keys';

const supabaseUrl = ENV.SUPABASE.URL;
const supabaseKey = ENV.SUPABASE.KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export default supabase;
