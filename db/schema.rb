# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_07_17_115742) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "active_storage_attachments", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.bigint "record_id", null: false
    t.string "record_type", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.string "content_type"
    t.datetime "created_at", null: false
    t.string "filename", null: false
    t.string "key", null: false
    t.text "metadata"
    t.string "service_name", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "application_status_logs", force: :cascade do |t|
    t.bigint "application_id", null: false
    t.string "changed_by"
    t.datetime "created_at", null: false
    t.string "from_status"
    t.text "note"
    t.string "to_status", null: false
    t.datetime "updated_at", null: false
    t.index ["application_id"], name: "index_application_status_logs_on_application_id"
  end

  create_table "applications", force: :cascade do |t|
    t.datetime "applied_at"
    t.string "cover_letter_generation_status"
    t.datetime "created_at", null: false
    t.bigint "job_id", null: false
    t.text "notes"
    t.string "notes_updated_by"
    t.bigint "profile_id", null: false
    t.string "resume_generation_status"
    t.string "status", default: "saved", null: false
    t.datetime "updated_at", null: false
    t.index ["created_at"], name: "index_applications_on_created_at"
    t.index ["job_id"], name: "index_applications_on_job_id"
    t.index ["profile_id", "job_id"], name: "index_applications_on_profile_id_and_job_id", unique: true
    t.index ["profile_id"], name: "index_applications_on_profile_id"
    t.index ["status"], name: "index_applications_on_status"
  end

  create_table "jobs", force: :cascade do |t|
    t.string "apply_url"
    t.string "company"
    t.datetime "created_at", null: false
    t.text "description"
    t.string "employment_type"
    t.datetime "expires_at"
    t.string "external_id", null: false
    t.text "full_description"
    t.datetime "last_synced_at"
    t.string "location"
    t.datetime "posted_at"
    t.jsonb "raw_data", default: {}
    t.string "remote_type"
    t.string "skills", default: [], array: true
    t.string "source", null: false
    t.string "status", default: "active", null: false
    t.string "title", null: false
    t.datetime "updated_at", null: false
    t.index ["expires_at"], name: "index_jobs_on_expires_at", where: "(expires_at IS NOT NULL)"
    t.index ["last_synced_at"], name: "index_jobs_on_last_synced_at"
    t.index ["posted_at"], name: "index_jobs_on_posted_at"
    t.index ["source", "external_id"], name: "index_jobs_on_source_and_external_id", unique: true
    t.index ["status", "posted_at"], name: "index_jobs_on_status_and_posted_at"
    t.index ["status", "source"], name: "index_jobs_on_status_and_source"
    t.index ["status"], name: "index_jobs_on_status"
  end

  create_table "profiles", force: :cascade do |t|
    t.string "certifications", default: [], array: true
    t.datetime "created_at", null: false
    t.string "education", default: ""
    t.string "email", default: ""
    t.integer "experience_years", default: 0
    t.string "github_url", default: ""
    t.string "linkedin_url", default: ""
    t.string "location", default: ""
    t.string "name", default: "", null: false
    t.string "parse_status", default: "pending", null: false
    t.string "phone", default: ""
    t.string "primary_skill", default: ""
    t.jsonb "projects", default: []
    t.string "skills", default: [], array: true
    t.string "status", default: "active", null: false
    t.datetime "updated_at", null: false
    t.bigint "user_id", null: false
    t.text "work_history", default: ""
    t.index "user_id, lower((email)::text)", name: "index_profiles_on_user_id_and_email", unique: true, where: "((email IS NOT NULL) AND ((email)::text <> ''::text))"
    t.index ["parse_status"], name: "index_profiles_on_parse_status"
    t.index ["status"], name: "index_profiles_on_status"
    t.index ["user_id"], name: "index_profiles_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.string "email", null: false
    t.string "first_name"
    t.string "last_name"
    t.string "password_digest", null: false
    t.string "role", default: "marketer", null: false
    t.string "status", default: "active", null: false
    t.datetime "updated_at", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
  add_foreign_key "application_status_logs", "applications"
  add_foreign_key "applications", "jobs"
  add_foreign_key "applications", "profiles"
  add_foreign_key "profiles", "users"
end
