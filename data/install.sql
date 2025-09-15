CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    uuid VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at timestamptz,
    nickname VARCHAR(255),
    avatar_url VARCHAR(255),
    locale VARCHAR(50),
    signin_type VARCHAR(50),
    signin_ip VARCHAR(255),
    signin_provider VARCHAR(50),
    signin_openid VARCHAR(255),
    UNIQUE (email, signin_provider)
);

CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    order_no VARCHAR(255) UNIQUE NOT NULL,
    created_at timestamptz,
    user_uuid VARCHAR(255) NOT NULL DEFAULT '',
    user_email VARCHAR(255) NOT NULL DEFAULT '',
    amount INT NOT NULL,
    interval VARCHAR(50),
    expired_at timestamptz,
    status VARCHAR(50) NOT NULL,
    stripe_session_id VARCHAR(255),
    credits INT NOT NULL,
    currency VARCHAR(50),
    sub_id VARCHAR(255),
    sub_interval_count int,
    sub_cycle_anchor int,
    sub_period_end int,
    sub_period_start int,
    sub_times int,
    product_id VARCHAR(255),
    product_name VARCHAR(255),
    valid_months int,
    order_detail TEXT,
    paid_at timestamptz,
    paid_email VARCHAR(255),
    paid_detail TEXT
);


CREATE TABLE apikeys (
    id SERIAL PRIMARY KEY,
    api_key VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(100),
    user_uuid VARCHAR(255) NOT NULL,
    created_at timestamptz,
    status VARCHAR(50)
);

CREATE TABLE credits (
    id SERIAL PRIMARY KEY,
    trans_no VARCHAR(255) UNIQUE NOT NULL,
    created_at timestamptz,
    user_uuid VARCHAR(255) NOT NULL,
    trans_type VARCHAR(50) NOT NULL,
    credits INT NOT NULL,
    order_no VARCHAR(255),
    expired_at timestamptz
);

CREATE TABLE posts (
    id SERIAL PRIMARY KEY,
    uuid VARCHAR(255) UNIQUE NOT NULL,
    slug VARCHAR(255),
    title VARCHAR(255),
    description TEXT,
    content TEXT,
    created_at timestamptz,
    updated_at timestamptz,
    status VARCHAR(50),
    cover_url VARCHAR(255),
    author_name VARCHAR(255),
    author_avatar_url VARCHAR(255),
    locale VARCHAR(50)
);

-- Tripo 任务记录表
CREATE TABLE tripo_tasks (
    id SERIAL PRIMARY KEY,
    task_id VARCHAR(255) UNIQUE NOT NULL,
    user_uuid VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    prompt TEXT,
    input_file_url TEXT,
    status VARCHAR(50) NOT NULL,
    progress INT DEFAULT 0,
    output_model_url TEXT,
    output_thumbnail_url TEXT,
    credits_used INT,
    created_at timestamptz,
    completed_at timestamptz,
    error_message TEXT,
    metadata JSONB
);

-- Tripo 模型库表
CREATE TABLE tripo_models (
    id SERIAL PRIMARY KEY,
    model_id VARCHAR(255) UNIQUE NOT NULL,
    user_uuid VARCHAR(255) NOT NULL,
    task_id VARCHAR(255) NOT NULL,
    title VARCHAR(255),
    description TEXT,
    thumbnail_url TEXT,
    model_url TEXT,
    is_public BOOLEAN DEFAULT false,
    likes INT DEFAULT 0,
    views INT DEFAULT 0,
    created_at timestamptz,
    tags TEXT[]
);

-- 为 Tripo 表添加索引
CREATE INDEX idx_tripo_tasks_user_uuid ON tripo_tasks(user_uuid);
CREATE INDEX idx_tripo_tasks_status ON tripo_tasks(status);
CREATE INDEX idx_tripo_tasks_created_at ON tripo_tasks(created_at);
CREATE INDEX idx_tripo_models_user_uuid ON tripo_models(user_uuid);
CREATE INDEX idx_tripo_models_is_public ON tripo_models(is_public);
CREATE INDEX idx_tripo_models_created_at ON tripo_models(created_at);