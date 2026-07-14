User.find_or_create_by!(email: "admin@webkorps.com") do |u|
  u.password = "Password123!"
  u.first_name = "Admin"
  u.last_name = "User"
  u.role = "admin"
  u.status = "active"
end

User.find_or_create_by!(email: "marketer@webkorps.com") do |u|
  u.password = "Password123!"
  u.first_name = "Marketing"
  u.last_name = "User"
  u.role = "marketer"
  u.status = "active"
end

puts "Seeded #{User.count} users"
