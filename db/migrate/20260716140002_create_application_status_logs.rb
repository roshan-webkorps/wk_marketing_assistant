class CreateApplicationStatusLogs < ActiveRecord::Migration[8.1]
  def change
    create_table :application_status_logs do |t|
      t.references :application, null: false, foreign_key: true
      t.string :from_status
      t.string :to_status, null: false
      t.text :note
      t.string :changed_by
      t.timestamps
    end
  end
end
