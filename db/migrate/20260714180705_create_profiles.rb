class CreateProfiles < ActiveRecord::Migration[8.1]
  def change
    create_table :profiles do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false, default: ""
      t.string :primary_skill, default: ""
      t.string :location, default: ""
      t.string :education, default: ""
      t.text :work_history, default: ""
      t.integer :experience_years, default: 0
      t.string :skills, array: true, default: []
      t.string :certifications, array: true, default: []
      t.string :status, null: false, default: "active"
      t.string :parse_status, null: false, default: "pending"
      t.timestamps
    end

    add_index :profiles, :status
    add_index :profiles, :parse_status
  end
end
