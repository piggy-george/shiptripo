-- 创建 Tripo 任务表
CREATE TABLE IF NOT EXISTS tripo_tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id VARCHAR(255) UNIQUE NOT NULL,
  user_uuid VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  progress INTEGER DEFAULT 0,
  prompt TEXT,
  output_model_url TEXT,
  output_thumbnail_url TEXT,
  credits_used INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  metadata JSONB,

  INDEX idx_user_uuid (user_uuid),
  INDEX idx_task_id (task_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at DESC)
);

-- 创建 Tripo 模型库表（用于用户保存的模型）
CREATE TABLE IF NOT EXISTS tripo_models (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id VARCHAR(255) UNIQUE NOT NULL,
  task_id VARCHAR(255) NOT NULL,
  user_uuid VARCHAR(255) NOT NULL,
  title VARCHAR(255),
  description TEXT,
  model_url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_public BOOLEAN DEFAULT false,
  tags TEXT[],
  likes INTEGER DEFAULT 0,
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  INDEX idx_user_uuid (user_uuid),
  INDEX idx_is_public (is_public),
  INDEX idx_created_at (created_at DESC),

  FOREIGN KEY (task_id) REFERENCES tripo_tasks(task_id)
);