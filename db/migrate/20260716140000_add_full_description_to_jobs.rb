class AddFullDescriptionToJobs < ActiveRecord::Migration[8.1]
  def change
    add_column :jobs, :full_description, :text
  end
end
