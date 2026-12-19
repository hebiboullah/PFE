-- Add pdf_url to factures so clients can download their invoice PDF

ALTER TABLE public.factures
ADD COLUMN IF NOT EXISTS pdf_url TEXT;

CREATE INDEX IF NOT EXISTS idx_factures_pdf_url ON public.factures(pdf_url);
