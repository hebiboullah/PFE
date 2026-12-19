-- 036 - Nouveau type de paiement : règlement d'une facture
--
-- Fichier séparé : PostgreSQL n'autorise pas l'utilisation d'une valeur
-- d'enum dans la transaction qui la crée. La logique est dans la 037.

ALTER TYPE public.payment_reference_type ADD VALUE IF NOT EXISTS 'facture';
