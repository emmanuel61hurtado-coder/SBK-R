create table app_user (
    id                 uuid primary key,
    email              text        not null check (length(email) <= 254),
    password_hash      text        not null,
    display_name       text        not null check (length(display_name) between 1 and 60),
    units              text        not null default 'METRIC' check (units in ('METRIC', 'IMPERIAL')),
    locale             text        not null default 'es-CO',
    policy_version     text        not null,
    policy_accepted_at timestamptz not null default now(),
    email_verified_at  timestamptz,
    created_at         timestamptz not null default now()
);
create unique index app_user_email on app_user (lower(email));

create table refresh_token (
    token_hash text primary key,
    user_id    uuid        not null references app_user on delete cascade,
    family_id  uuid        not null,
    expires_at timestamptz not null,
    rotated_at timestamptz,
    revoked_at timestamptz
);
create index refresh_token_user on refresh_token (user_id);
create index refresh_token_family on refresh_token (family_id);

create table action_token (
    token_hash text primary key,
    user_id    uuid        not null references app_user on delete cascade,
    purpose    text        not null check (purpose in ('VERIFY_EMAIL', 'RESET_PASSWORD')),
    expires_at timestamptz not null,
    used_at    timestamptz
);
create index action_token_user on action_token (user_id);

create sequence record_seq;

create table sync_record (
    user_id    uuid        not null references app_user on delete cascade,
    type       text        not null,
    id         text        not null,
    version    bigint      not null,
    seq        bigint      not null,
    deleted    boolean     not null,
    data       jsonb,
    updated_at timestamptz not null default now(),
    primary key (user_id, type, id),
    check (deleted = (data is null))
);
create index sync_record_seq on sync_record (user_id, seq);

create table sample_chunk (
    user_id uuid    not null references app_user on delete cascade,
    ride_id text    not null,
    idx     integer not null check (idx >= 0),
    data    jsonb   not null,
    primary key (user_id, ride_id, idx)
);
