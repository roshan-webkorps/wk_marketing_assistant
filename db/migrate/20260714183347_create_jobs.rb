class CreateJobs < ActiveRecord::Migration[8.1]
  def change
    create_table :jobs do |t|
      t.string :source, null: false
      t.string :external_id, null: false
      t.string :title, null: false
      t.string :company
      t.string :location
      t.text :description
      t.string :apply_url
      t.string :employment_type
      t.string :remote_type
      t.datetime :posted_at
      t.datetime :expires_at
      t.string :status, null: false, default: "active"
      t.datetime :last_synced_at
      t.jsonb :raw_data, default: {}
      t.timestamps
    end

    add_index :jobs, %i[source external_id], unique: true
    add_index :jobs, :status
    add_index :jobs, :posted_at
  end
end
