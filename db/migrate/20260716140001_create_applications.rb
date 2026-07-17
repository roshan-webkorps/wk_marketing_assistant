class CreateApplications < ActiveRecord::Migration[8.1]
  def change
    create_table :applications do |t|
      t.references :profile, null: false, foreign_key: true
      t.references :job, null: false, foreign_key: true
      t.string :status, null: false, default: "saved"
      t.string :resume_generation_status
      t.string :cover_letter_generation_status
      t.text :notes
      t.datetime :applied_at
      t.timestamps
    end

    add_index :applications, [ :profile_id, :job_id ], unique: true
  end
end
