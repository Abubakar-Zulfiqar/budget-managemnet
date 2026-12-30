-- Create loans table for loan management
CREATE TABLE IF NOT EXISTS loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  person_name VARCHAR(255) NOT NULL,
  loan_type VARCHAR(20) NOT NULL CHECK (loan_type IN ('given', 'taken')),
  total_amount DECIMAL(10,2) NOT NULL,
  remaining_amount DECIMAL(10,2) NOT NULL,
  interest_rate DECIMAL(5,2) DEFAULT 0,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  due_date TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'overdue')),
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create loan_payments table to track payment history
CREATE TABLE IF NOT EXISTS loan_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_loans_user_id ON loans(user_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS idx_loans_loan_type ON loans(loan_type);
CREATE INDEX IF NOT EXISTS idx_loans_due_date ON loans(due_date);
CREATE INDEX IF NOT EXISTS idx_loan_payments_loan_id ON loan_payments(loan_id);
CREATE INDEX IF NOT EXISTS idx_loan_payments_user_id ON loan_payments(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_payments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Loans policies
DROP POLICY IF EXISTS "Users can view own loans" ON loans;
CREATE POLICY "Users can view own loans" ON loans FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own loans" ON loans;
CREATE POLICY "Users can insert own loans" ON loans FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own loans" ON loans;
CREATE POLICY "Users can update own loans" ON loans FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own loans" ON loans;
CREATE POLICY "Users can delete own loans" ON loans FOR DELETE USING (auth.uid() = user_id);

-- Loan payments policies
DROP POLICY IF EXISTS "Users can view own loan payments" ON loan_payments;
CREATE POLICY "Users can view own loan payments" ON loan_payments FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own loan payments" ON loan_payments;
CREATE POLICY "Users can insert own loan payments" ON loan_payments FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own loan payments" ON loan_payments;
CREATE POLICY "Users can update own loan payments" ON loan_payments FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own loan payments" ON loan_payments;
CREATE POLICY "Users can delete own loan payments" ON loan_payments FOR DELETE USING (auth.uid() = user_id);

-- Create function to update loan status based on remaining amount and due date
CREATE OR REPLACE FUNCTION update_loan_status()
RETURNS TRIGGER AS $$
BEGIN
  -- If remaining amount is 0, mark as completed
  IF NEW.remaining_amount <= 0 THEN
    NEW.status := 'completed';
    NEW.remaining_amount := 0;
  -- If due date has passed and remaining amount > 0, mark as overdue
  ELSIF NEW.due_date IS NOT NULL AND NEW.due_date < NOW() AND NEW.remaining_amount > 0 THEN
    NEW.status := 'overdue';
  -- Otherwise, mark as active
  ELSIF NEW.remaining_amount > 0 THEN
    NEW.status := 'active';
  END IF;
  
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update loan status
DROP TRIGGER IF EXISTS trigger_update_loan_status ON loans;
CREATE TRIGGER trigger_update_loan_status
  BEFORE INSERT OR UPDATE ON loans
  FOR EACH ROW
  EXECUTE FUNCTION update_loan_status();

-- Create function to update loan remaining amount when payment is added
CREATE OR REPLACE FUNCTION update_loan_remaining_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the loan's remaining amount
  UPDATE loans 
  SET remaining_amount = remaining_amount - NEW.amount,
      updated_at = NOW()
  WHERE id = NEW.loan_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update loan remaining amount when payment is added
DROP TRIGGER IF EXISTS trigger_update_loan_remaining_amount ON loan_payments;
CREATE TRIGGER trigger_update_loan_remaining_amount
  AFTER INSERT ON loan_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_loan_remaining_amount();

-- Create function to restore loan remaining amount when payment is deleted
CREATE OR REPLACE FUNCTION restore_loan_remaining_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- Restore the loan's remaining amount
  UPDATE loans 
  SET remaining_amount = remaining_amount + OLD.amount,
      updated_at = NOW()
  WHERE id = OLD.loan_id;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically restore loan remaining amount when payment is deleted
DROP TRIGGER IF EXISTS trigger_restore_loan_remaining_amount ON loan_payments;
CREATE TRIGGER trigger_restore_loan_remaining_amount
  AFTER DELETE ON loan_payments
  FOR EACH ROW
  EXECUTE FUNCTION restore_loan_remaining_amount();


