class AddNotesUpdatedByToApplications < ActiveRecord::Migration[8.0]
  def change
    add_column :applications, :notes_updated_by, :string
  end
end
