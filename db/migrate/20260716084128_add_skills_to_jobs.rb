class AddSkillsToJobs < ActiveRecord::Migration[8.1]
  def change
    add_column :jobs, :skills, :string, array: true, default: []
  end
end
