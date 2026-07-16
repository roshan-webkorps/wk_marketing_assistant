class AddContactToProfiles < ActiveRecord::Migration[8.1]
  def change
    add_column :profiles, :email, :string, default: ""
    add_column :profiles, :phone, :string, default: ""

    # Case-insensitive unique index per user, only for non-blank emails
    execute <<~SQL
      CREATE UNIQUE INDEX index_profiles_on_user_id_and_email
      ON profiles (user_id, lower(email))
      WHERE email IS NOT NULL AND email <> ''
    SQL
  end
end
