-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 28, 2026 at 11:05 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `dress_marketplace`
--

-- --------------------------------------------------------

--
-- Table structure for table `cart`
--

CREATE TABLE `cart` (
  `id` int(11) NOT NULL,
  `customer_id` int(11) NOT NULL,
  `dress_id` int(11) NOT NULL,
  `quantity` int(11) DEFAULT 1,
  `added_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `companies`
--

CREATE TABLE `companies` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `contact_email` varchar(100) DEFAULT NULL,
  `contact_phone` varchar(15) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `companies`
--

INSERT INTO `companies` (`id`, `name`, `contact_email`, `contact_phone`, `address`, `is_active`, `created_at`) VALUES
(1, 'Aurora Marketing', 'contact@aurora.com', '0111234567', '123 Aurora Street, Colombo', 1, '2026-01-16 21:46:52'),
(2, 'Vibe Marketing', 'info@vibemarketing.com', '0112345678', '456 Vibe Avenue, Kandy', 1, '2026-01-16 21:46:52'),
(3, 'Silk Marketing', 'hello@silkmarketing.com', '0113456789', '789 Silk Road, Galle', 1, '2026-01-16 21:46:52');

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(120) NOT NULL,
  `password_hash` varchar(200) NOT NULL,
  `mobile` varchar(15) NOT NULL,
  `address` text NOT NULL,
  `dob` date NOT NULL,
  `gender` varchar(10) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `customers`
--

INSERT INTO `customers` (`id`, `name`, `email`, `password_hash`, `mobile`, `address`, `dob`, `gender`, `created_at`, `updated_at`, `is_active`) VALUES
(1, 'Admin User', 'admin@example.com', '$2b$12$YourHashedPasswordHere', '0770000000', '123 Admin St', '1990-01-01', 'Male', '2026-01-13 12:58:03', '2026-01-13 12:58:03', 1),
(2, 'John Doe', 'john@example.com', '$2b$12$AnotherHashedPassword', '0771234567', '456 Main St', '1992-05-15', 'Male', '2026-01-13 12:58:03', '2026-01-13 12:58:03', 1),
(3, 'Patrick Hammond', 'tyhoxidyj@mailinator.com', 'scrypt:32768:8:1$bxnQ7LWjyjZhTcQO$e51b6240a0a758ce9189cea626fc687d6b1802fc500fbc6f7c5e649ab524545bc558e401920213907b215656a57cfbb71d03c11fba6bafebc3c7ee8d086547aa', '0774241242', 'Sunt ad hic veritati', '2004-08-15', 'Male', '2026-01-16 10:46:22', '2026-01-16 10:46:22', 1),
(4, 'Varanan', 'rumydama@mailinator.com', 'scrypt:32768:8:1$Mu21ieycRL4xhOw5$08db775d0e20981041de65bd5f97bc796a0c5e6baaa82e1f1c4e398b09b315ca5a2d77af3ad1f59b0d63d81391e5c486582b7156d075b7a2ba34c1d036759273', '', 'Qui qui adipisci vel', '1992-03-04', 'Male', '2026-01-16 11:12:18', '2026-01-22 17:21:54', 1),
(5, 'Eaton Head', 'jyraso@mailinator.com', 'scrypt:32768:8:1$6LMUvmuGEG8Rm6F4$080cfe3d82fa47efa996a1eebbf02be1714b56441b01c1b9c1007dd2bd5940d56f7db48974b39a31cae4e5860d15b84c8196170494961a748fe464c560eb069e', '0774563214', 'Nihil iste quaerat d', '2019-05-03', 'Female', '2026-01-16 11:15:55', '2026-01-16 11:15:55', 1),
(6, 'Medge Mitchell', 'saxoru@mailinator.com', 'scrypt:32768:8:1$xNEQlxJ3KBYpaI2x$3785fc8c19f9b0ffea8724654d966e606202e04ab8bc129e8332ecd299fb3d9ccb28f5ec677c41909b04ce2bbf7381506bf08fd3371a7e6b5c501fae86cbb8c1', '0775869123', 'Nihil architecto tem', '1999-08-16', 'Female', '2026-01-16 16:53:57', '2026-01-28 21:16:35', 1),
(7, 'Moses Estrada', 'zeqec@mailinator.com', 'scrypt:32768:8:1$gIQzAv8S3rEtiKG2$15746a98ba21d9c2a7da939f2d29b2b69b8ddee98239acf9ba1e5d74fa242ae6423e79a01b6db18640e58e273696771a17ba6d89efa2b4b923c7db131ae9870b', '0778596321', 'Voluptatem Iste eni', '1999-02-03', 'Female', '2026-01-16 18:07:45', '2026-01-28 22:00:00', 1),
(8, 'Harper Wolf', 'domes@mailinator.com', 'scrypt:32768:8:1$q9l6Il3RTgik9Qwo$d63214915d6baf2eeb788bab12f8f49588743af33fa94a3a1aef168969f4462f0e8b49a1e35dde7335dc372facd4a0be5badfab77d713c38a148d32535720600', '0774512369', 'Repellendus Volupta', '1999-11-11', 'Female', '2026-01-16 18:56:01', '2026-01-28 21:06:48', 1),
(9, 'Jordan Stein', 'dabasatuj@mailinator.com', 'scrypt:32768:8:1$q3Egvs7Ya7aGZth3$285433b22028b832d96064b8bd17d9e67728999ce69acc4ec7c792b424e31411136aa288b12b853cb7fcbd54d49ada10e7b5956002ac414b5bb845217b1dddce', '0778545159', 'Dolore distinctio E', '1996-01-19', 'Female', '2026-01-20 22:31:08', '2026-01-20 22:31:08', 1),
(10, 'Emi Gamble', 'gimah@mailinator.com', 'scrypt:32768:8:1$uZ6rWVDGOjagFLkV$0355b7a4d366f7b295a69f2c6da9d9696d5480ad09c473ed213dd396c8252e8b7ea0eeb8733740170ba0e0168d3bd484b999ae82ef4bff1eec54315237a58d69', '0774859159', 'Non ea ut qui eius e', '2003-08-16', 'Male', '2026-01-28 17:24:13', '2026-01-28 17:24:13', 1),
(11, 'Nathaniel Andrews', 'gojun@mailinator.com', 'scrypt:32768:8:1$w1PuPGxNtBzZbF3b$be531fbf65bee7e6135020c04846cd34fa4cc67350ebc853f954cbc53b467481f7bc6a46c7b1f8508e2902eb9c9592981626d621c5dd25f1726fd825b68231de', '0775263951', 'Dolorem corporis ad ', '2017-07-22', 'Other', '2026-01-28 21:05:28', '2026-01-28 21:05:28', 1);

-- --------------------------------------------------------

--
-- Table structure for table `dresses`
--

CREATE TABLE `dresses` (
  `id` int(11) NOT NULL,
  `name` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `category` varchar(50) NOT NULL,
  `size` varchar(20) NOT NULL,
  `color` varchar(50) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `stock_quantity` int(11) DEFAULT 0,
  `image_url` varchar(500) DEFAULT NULL,
  `company` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_available` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `dresses`
--

INSERT INTO `dresses` (`id`, `name`, `description`, `category`, `size`, `color`, `price`, `stock_quantity`, `image_url`, `company`, `created_at`, `updated_at`, `is_available`) VALUES
(1, 'Red Evening Gown', 'Elegant red evening gown', 'Evening Wear', 'M', 'Red', 12999.99, 4, NULL, '3', '2026-01-13 12:58:04', '2026-01-23 20:34:31', 1),
(2, 'Blue Casual Dress', 'Comfortable blue dress', 'Casual', 'S', 'Blue', 4999.99, 24, NULL, '3', '2026-01-13 12:58:04', '2026-01-28 21:21:59', 1),
(3, 'Ex et libero sit vo', 'Veniam rerum iusto ', 'Traditional', 'XL', 'Red', 11000.00, 45, 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxAQEBUQEA0QDxUVFhcVFQ8QDQ8PDw8QFRUXFxUVFRUYHSggGBolGxcVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQFy0dHR0tLS0tLS0tLS0tLS0rLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLSstLS0tLS0tLS0tLf/AABEIAQEAxAMBEQACEQEDEQH/xAAcAAEAAgIDAQAAAAAAAAAAAAAAAwQCBQEGBwj/xABDEAACAQMBAwgHBQUHBQEAAAAAAQIDBBEhBRIxBgciMkFRYYETFCNxkZKhQoKxssFSU2Jz8BU0NUNjotElcpTD4Rf/xAAaAQEAAwEBAQAAAAAAAAAAAAAAAQIDBAYF/8QANBEBAAEDAwMCAwcCBwEAAAAAAAECAxEEITEFEkETMiJRcWGBkaGxwdEzUhQVIzRC4fAk/9oAD', '1', '2026-01-21 12:55:42', '2026-01-22 21:38:13', 1),
(4, 'Cupiditate dolorum r', 'Esse odio pariatur', 'Fall', 'M', 'Black', 32.00, 2, 'https://www.docef.us', '3', '2026-01-22 21:01:45', '2026-01-22 21:01:45', 1),
(5, 'Non consequatur rec', 'Dolore aut quam hic ', 'Traditional', 'L', 'Pink', 86.00, 84, 'https://www.fudovataher.co.uk', '1', '2026-01-28 16:12:16', '2026-01-28 16:12:16', 1),
(6, 'Quas voluptate labor', 'Praesentium ea incid', 'Summer', 'XXL', 'Green', 7200.00, 95, 'https://www.hujudazyzusewub.co', '1', '2026-01-28 21:58:09', '2026-01-28 21:58:09', 1);

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `company` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `message` text NOT NULL,
  `type` varchar(50) DEFAULT 'info',
  `priority` varchar(20) DEFAULT 'medium',
  `read` tinyint(1) DEFAULT 0,
  `timestamp` datetime DEFAULT current_timestamp(),
  `insights` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `company`, `title`, `message`, `type`, `priority`, `read`, `timestamp`, `insights`) VALUES
(16, 1, '🤖 AI Sales Forecast - Winter Season', 'AI-powered sales forecast for Winter season. Predicted revenue: LKR 85,814 with 98% confidence. 2 top opportunities identified.', 'ai_decision', 'high', 0, '2026-01-23 22:58:25', '🤖 **AI SALES FORECAST - COMPANY 1**\nSeason: Winter | Generated: 2026-01-23 22:58\n============================================================\n\n📊 **CURRENT PERFORMANCE (Last 90 Days)**\nTotal Revenue: LKR 66,011.00\nUnits Sold: 7\nTransactions: 3\nAvg Order Value: LKR 22,003.67\nProduct Categories: 1\nUnique Customers: 2\n\n💼 **FORECAST SUMMARY**\nPredicted Revenue: LKR 85,814\nForecast Confidence: 98%\n\n🏆 **TOP 2 PRODUCT RECOMMENDATIONS**\n1. Traditional (Female)\n   Forecast: LKR 42,914 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n2. Traditional (Male)\n   Forecast: LKR 42,900 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n💡 **STRATEGIC INSIGHTS**\n📊 **Overall Forecast for Company 1**: LKR 85,814 (+30.0% vs current)\n🏆 **Top Category**: Traditional - LKR 85,814 (98% confidence)\n👥 **Female Market**: LKR 42,914 (50.0% of total)\n👥 **Male Market**: LKR 42,900 (50.0% of total)\n📈 **High Growth Opportunities**: 2 product segments with 20%+ growth potential\n  • Traditional (Female) - +30.0% growth\n\n📋 **RECOMMENDED ACTIONS**\n1. Review and adjust inventory levels for top 5 categories\n2. Develop targeted marketing campaigns for high-growth segments\n3. Optimize pricing strategy based on demand forecast\n4. Monitor competitor activities in key categories\n5. Prepare seasonal promotions for Winter\n\nThis is an AI-generated recommendation. Please verify with your team before implementation.'),
(17, 3, '🤖 AI Sales Forecast - Winter Season', 'AI-powered sales forecast for Winter season. Predicted revenue: LKR 237,592 with 92% confidence. 5 top opportunities identified.', 'ai_decision', 'high', 0, '2026-01-23 22:58:26', '🤖 **AI SALES FORECAST - COMPANY 3**\nSeason: Winter | Generated: 2026-01-23 22:58\n============================================================\n\n📊 **CURRENT PERFORMANCE (Last 90 Days)**\nTotal Revenue: LKR 116,995.91\nUnits Sold: 13\nTransactions: 7\nAvg Order Value: LKR 15,132.35\nProduct Categories: 3\nUnique Customers: 4\n\n💼 **FORECAST SUMMARY**\nPredicted Revenue: LKR 237,592\nForecast Confidence: 92%\n\n🏆 **TOP 5 PRODUCT RECOMMENDATIONS**\n1. Evening Wear (Female)\n   Forecast: LKR 104,649 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n2. Evening Wear (Male)\n   Forecast: LKR 34,556 | Growth: +165.8% | Confidence: Very Strong\n   Category: High Sales\n\n3. Casual (Female)\n   Forecast: LKR 34,356 | Growth: +129.1% | Confidence: Very Strong\n   Category: High Sales\n\n4. Casual (Male)\n   Forecast: LKR 34,204 | Growth: +584.1% | Confidence: Very Strong\n   Category: High Sales\n\n5. Fall (Female)\n   Forecast: LKR 29,828 | Growth: +752.5% | Confidence: Strong\n   Category: High Sales\n\n💡 **STRATEGIC INSIGHTS**\n📊 **Overall Forecast for Company 3**: LKR 237,592 (+103.1% vs current)\n🏆 **Top Category**: Evening Wear - LKR 139,204 (97% confidence)\n👥 **Female Market**: LKR 168,832 (71.1% of total)\n👥 **Male Market**: LKR 68,760 (28.9% of total)\n📈 **High Growth Opportunities**: 5 product segments with 20%+ growth potential\n  • Fall (Female) - +752.5% growth\n\n📋 **RECOMMENDED ACTIONS**\n1. Review and adjust inventory levels for top 5 categories\n2. Develop targeted marketing campaigns for high-growth segments\n3. Optimize pricing strategy based on demand forecast\n4. Monitor competitor activities in key categories\n5. Prepare seasonal promotions for Winter\n\nThis is an AI-generated recommendation. Please verify with your team before implementation.'),
(18, 1, '🤖 AI Sales Forecast - Winter Season', 'AI-powered sales forecast for Winter season. Predicted revenue: LKR 85,814 with 98% confidence. 2 top opportunities identified.', 'ai_decision', 'high', 0, '2026-01-23 23:31:43', '🤖 **AI SALES FORECAST - COMPANY 1**\nSeason: Winter | Generated: 2026-01-23 23:31\n============================================================\n\n📊 **CURRENT PERFORMANCE (Last 90 Days)**\nTotal Revenue: LKR 66,011.00\nUnits Sold: 7\nTransactions: 3\nAvg Order Value: LKR 22,003.67\nProduct Categories: 1\nUnique Customers: 2\n\n💼 **FORECAST SUMMARY**\nPredicted Revenue: LKR 85,814\nForecast Confidence: 98%\n\n🏆 **TOP 2 PRODUCT RECOMMENDATIONS**\n1. Traditional (Female)\n   Forecast: LKR 42,914 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n2. Traditional (Male)\n   Forecast: LKR 42,900 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n💡 **STRATEGIC INSIGHTS**\n📊 **Overall Forecast for Company 1**: LKR 85,814 (+30.0% vs current)\n🏆 **Top Category**: Traditional - LKR 85,814 (98% confidence)\n👥 **Female Market**: LKR 42,914 (50.0% of total)\n👥 **Male Market**: LKR 42,900 (50.0% of total)\n📈 **High Growth Opportunities**: 2 product segments with 20%+ growth potential\n  • Traditional (Female) - +30.0% growth\n\n📋 **RECOMMENDED ACTIONS**\n1. Review and adjust inventory levels for top 5 categories\n2. Develop targeted marketing campaigns for high-growth segments\n3. Optimize pricing strategy based on demand forecast\n4. Monitor competitor activities in key categories\n5. Prepare seasonal promotions for Winter\n\nThis is an AI-generated recommendation. Please verify with your team before implementation.'),
(19, 3, '🤖 AI Sales Forecast - Winter Season', 'AI-powered sales forecast for Winter season. Predicted revenue: LKR 237,592 with 92% confidence. 5 top opportunities identified.', 'ai_decision', 'high', 0, '2026-01-23 23:31:45', '🤖 **AI SALES FORECAST - COMPANY 3**\nSeason: Winter | Generated: 2026-01-23 23:31\n============================================================\n\n📊 **CURRENT PERFORMANCE (Last 90 Days)**\nTotal Revenue: LKR 116,995.91\nUnits Sold: 13\nTransactions: 7\nAvg Order Value: LKR 15,132.35\nProduct Categories: 3\nUnique Customers: 4\n\n💼 **FORECAST SUMMARY**\nPredicted Revenue: LKR 237,592\nForecast Confidence: 92%\n\n🏆 **TOP 5 PRODUCT RECOMMENDATIONS**\n1. Evening Wear (Female)\n   Forecast: LKR 104,649 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n2. Evening Wear (Male)\n   Forecast: LKR 34,556 | Growth: +165.8% | Confidence: Very Strong\n   Category: High Sales\n\n3. Casual (Female)\n   Forecast: LKR 34,356 | Growth: +129.1% | Confidence: Very Strong\n   Category: High Sales\n\n4. Casual (Male)\n   Forecast: LKR 34,204 | Growth: +584.1% | Confidence: Very Strong\n   Category: High Sales\n\n5. Fall (Female)\n   Forecast: LKR 29,828 | Growth: +752.5% | Confidence: Strong\n   Category: High Sales\n\n💡 **STRATEGIC INSIGHTS**\n📊 **Overall Forecast for Company 3**: LKR 237,592 (+103.1% vs current)\n🏆 **Top Category**: Evening Wear - LKR 139,204 (97% confidence)\n👥 **Female Market**: LKR 168,832 (71.1% of total)\n👥 **Male Market**: LKR 68,760 (28.9% of total)\n📈 **High Growth Opportunities**: 5 product segments with 20%+ growth potential\n  • Fall (Female) - +752.5% growth\n\n📋 **RECOMMENDED ACTIONS**\n1. Review and adjust inventory levels for top 5 categories\n2. Develop targeted marketing campaigns for high-growth segments\n3. Optimize pricing strategy based on demand forecast\n4. Monitor competitor activities in key categories\n5. Prepare seasonal promotions for Winter\n\nThis is an AI-generated recommendation. Please verify with your team before implementation.'),
(20, 1, '🤖 AI Sales Forecast - Winter Season', 'AI-powered sales forecast for Winter season. Predicted revenue: LKR 85,814 with 98% confidence. 2 top opportunities identified.', 'ai_decision', 'high', 0, '2026-01-28 21:58:47', '🤖 **AI SALES FORECAST - COMPANY 1**\nSeason: Winter | Generated: 2026-01-28 21:58\n============================================================\n\n📊 **CURRENT PERFORMANCE (Last 90 Days)**\nTotal Revenue: LKR 66,011.00\nUnits Sold: 7\nTransactions: 3\nAvg Order Value: LKR 22,003.67\nProduct Categories: 1\nUnique Customers: 2\n\n💼 **FORECAST SUMMARY**\nPredicted Revenue: LKR 85,814\nForecast Confidence: 98%\n\n🏆 **TOP 2 PRODUCT RECOMMENDATIONS**\n1. Traditional (Female)\n   Forecast: LKR 42,914 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n2. Traditional (Male)\n   Forecast: LKR 42,900 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n💡 **STRATEGIC INSIGHTS**\n📊 **Overall Forecast for Company 1**: LKR 85,814 (+30.0% vs current)\n🏆 **Top Category**: Traditional - LKR 85,814 (98% confidence)\n👥 **Female Market**: LKR 42,914 (50.0% of total)\n👥 **Male Market**: LKR 42,900 (50.0% of total)\n📈 **High Growth Opportunities**: 2 product segments with 20%+ growth potential\n  • Traditional (Female) - +30.0% growth\n\n📋 **RECOMMENDED ACTIONS**\n1. Review and adjust inventory levels for top 5 categories\n2. Develop targeted marketing campaigns for high-growth segments\n3. Optimize pricing strategy based on demand forecast\n4. Monitor competitor activities in key categories\n5. Prepare seasonal promotions for Winter\n\nThis is an AI-generated recommendation. Please verify with your team before implementation.'),
(21, 3, '🤖 AI Sales Forecast - Winter Season', 'AI-powered sales forecast for Winter season. Predicted revenue: LKR 237,592 with 92% confidence. 5 top opportunities identified.', 'ai_decision', 'high', 0, '2026-01-28 21:58:48', '🤖 **AI SALES FORECAST - COMPANY 3**\nSeason: Winter | Generated: 2026-01-28 21:58\n============================================================\n\n📊 **CURRENT PERFORMANCE (Last 90 Days)**\nTotal Revenue: LKR 121,995.90\nUnits Sold: 14\nTransactions: 8\nAvg Order Value: LKR 14,119.11\nProduct Categories: 3\nUnique Customers: 4\n\n💼 **FORECAST SUMMARY**\nPredicted Revenue: LKR 237,592\nForecast Confidence: 92%\n\n🏆 **TOP 5 PRODUCT RECOMMENDATIONS**\n1. Evening Wear (Female)\n   Forecast: LKR 104,649 | Growth: +30.0% | Confidence: Very Strong\n   Category: High Sales\n\n2. Evening Wear (Male)\n   Forecast: LKR 34,556 | Growth: +165.8% | Confidence: Very Strong\n   Category: High Sales\n\n3. Casual (Female)\n   Forecast: LKR 34,356 | Growth: +71.8% | Confidence: Very Strong\n   Category: High Sales\n\n4. Casual (Male)\n   Forecast: LKR 34,204 | Growth: +584.1% | Confidence: Very Strong\n   Category: High Sales\n\n5. Fall (Female)\n   Forecast: LKR 29,828 | Growth: +752.5% | Confidence: Strong\n   Category: High Sales\n\n💡 **STRATEGIC INSIGHTS**\n📊 **Overall Forecast for Company 3**: LKR 237,592 (+94.8% vs current)\n🏆 **Top Category**: Evening Wear - LKR 139,204 (97% confidence)\n👥 **Female Market**: LKR 168,832 (71.1% of total)\n👥 **Male Market**: LKR 68,760 (28.9% of total)\n📈 **High Growth Opportunities**: 5 product segments with 20%+ growth potential\n  • Fall (Female) - +752.5% growth\n\n📋 **RECOMMENDED ACTIONS**\n1. Review and adjust inventory levels for top 5 categories\n2. Develop targeted marketing campaigns for high-growth segments\n3. Optimize pricing strategy based on demand forecast\n4. Monitor competitor activities in key categories\n5. Prepare seasonal promotions for Winter\n\nThis is an AI-generated recommendation. Please verify with your team before implementation.');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `customer_id` int(11) NOT NULL,
  `order_number` varchar(50) DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `status` varchar(50) DEFAULT NULL,
  `payment_method` varchar(50) DEFAULT NULL,
  `payment_status` varchar(50) DEFAULT NULL,
  `shipping_address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `postal_code` varchar(20) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `dress_id` int(11) NOT NULL,
  `dress_name` varchar(200) DEFAULT NULL,
  `quantity` int(11) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `created_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `sale_id` int(11) NOT NULL,
  `payment_method` varchar(20) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `transaction_id` varchar(100) DEFAULT NULL,
  `payment_status` varchar(20) NOT NULL,
  `payment_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `notes` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `sale_id`, `payment_method`, `amount`, `transaction_id`, `payment_status`, `payment_date`, `notes`) VALUES
(1, 1, 'cash', 9347.80, NULL, 'pending', '2026-01-16 19:15:45', 'Payment via cash'),
(2, 2, 'cash', 8247.80, NULL, 'pending', '2026-01-17 17:39:20', 'Payment via cash'),
(3, 3, 'cash', 11.00, NULL, 'pending', '2026-01-21 13:05:05', 'Payment via cash'),
(4, 4, 'cash', 33000.00, NULL, 'pending', '2026-01-21 13:06:54', 'Payment via cash'),
(5, 5, 'cash', 4999.99, NULL, 'pending', '2026-01-21 13:25:48', 'Payment via cash'),
(6, 6, 'cash', 4999.99, NULL, 'pending', '2026-01-22 16:43:30', 'Payment via cash'),
(7, 7, 'cash', 12999.99, NULL, 'pending', '2026-01-22 17:31:50', 'Payment via cash'),
(8, 8, 'cash', 33000.00, NULL, 'pending', '2026-01-22 18:01:02', 'Payment via cash'),
(9, 12, 'cash', 12999.99, NULL, 'pending', '2026-01-23 08:50:15', 'Payment via cash for order ORD-20260123085015-23C81D0C'),
(10, 13, 'cash', 64999.95, NULL, 'pending', '2026-01-23 20:34:31', 'Payment via cash for order ORD-20260123203431-564EC3F4'),
(11, 14, 'cash', 4999.99, NULL, 'pending', '2026-01-28 21:21:59', 'Payment via cash for order ORD-20260128212159-7B99A680');

-- --------------------------------------------------------

--
-- Table structure for table `sales`
--

CREATE TABLE `sales` (
  `id` int(11) NOT NULL,
  `order_id` varchar(50) NOT NULL,
  `user_id` varchar(50) DEFAULT NULL,
  `customer_name` varchar(100) NOT NULL,
  `customer_email` varchar(100) DEFAULT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `tax` decimal(10,2) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `payment_method` varchar(20) NOT NULL,
  `payment_status` varchar(20) NOT NULL,
  `order_status` varchar(20) DEFAULT 'pending',
  `shipping_address` text DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `sales`
--

INSERT INTO `sales` (`id`, `order_id`, `user_id`, `customer_name`, `customer_email`, `subtotal`, `tax`, `total`, `payment_method`, `payment_status`, `order_status`, `shipping_address`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'ORD-MKH9DUUW-0I7PFU', '8', 'Harper Wolf', 'domes@mailinator.com', 8498.00, 849.80, 9347.80, 'cash', 'pending', 'processing', 'Repellendus Volupta', 'Phone: Not provided', '2026-01-16 19:15:45', '2026-01-16 19:15:45'),
(2, 'ORD-MKILDQ42-6Y9S9T', '8', 'Harper Wolf', 'domes@mailinator.com', 7498.00, 749.80, 8247.80, 'cash', 'pending', 'processing', 'Repellendus Volupta', 'Phone: Not provided', '2026-01-17 17:39:20', '2026-01-17 17:39:20'),
(3, 'ORD-MKO1CG2S-5NODA6', '6', 'Medge Mitchell', 'saxoru@mailinator.com', 11.00, 0.00, 11.00, 'cash', 'pending', 'processing', 'Nihil architecto tem', 'Phone: Not provided', '2026-01-21 13:05:05', '2026-01-21 13:05:05'),
(4, 'ORD-MKO1ES0F-3K2GIO', '6', 'Medge Mitchell', 'saxoru@mailinator.com', 33000.00, 0.00, 33000.00, 'cash', 'pending', 'processing', 'Nihil architecto tem', 'Phone: Not provided', '2026-01-21 13:06:54', '2026-01-21 13:06:54'),
(5, 'ORD-MKO232MI-ACW4AI', '6', 'Medge Mitchell', 'saxoru@mailinator.com', 4999.99, 0.00, 4999.99, 'cash', 'pending', 'processing', 'Nihil architecto tem', 'Phone: Not provided', '2026-01-21 13:25:48', '2026-01-21 13:25:48'),
(6, 'ORD-MKPOL6C1-DEMWW6', '4', 'Jemima Park', 'rumydama@mailinator.com', 4999.99, 0.00, 4999.99, 'cash', 'pending', 'processing', 'Qui qui adipisci vel', 'Phone: Not provided', '2026-01-22 16:43:30', '2026-01-22 16:43:30'),
(7, 'ORD-MKPQBBV8-13UPVC', '4', 'Varanan', 'rumydama@mailinator.com', 12999.99, 0.00, 12999.99, 'cash', 'pending', 'processing', 'Qui qui adipisci vel', 'Phone: Not provided', '2026-01-22 17:31:50', '2026-01-22 17:31:50'),
(8, 'ORD-MKPRCWC4-QGEPL2', '7', 'Moses Estrada', 'zeqec@mailinator.com', 33000.00, 0.00, 33000.00, 'cash', 'pending', 'processing', 'Voluptatem Iste eni', 'Phone: Not provided', '2026-01-22 18:01:02', '2026-01-22 18:01:02'),
(12, 'ORD-20260123085015-23C81D0C', '6', 'Medge Mitchell', 'saxoru@mailinator.com', 12999.99, 0.00, 12999.99, 'cash', 'pending', 'processing', 'Nihil architecto tem', 'Phone: Not provided', '2026-01-23 08:50:15', '2026-01-23 08:50:15'),
(13, 'ORD-20260123203431-564EC3F4', '5', 'Eaton Head', 'jyraso@mailinator.com', 64999.95, 0.00, 64999.95, 'cash', 'pending', 'processing', 'Nihil iste quaerat d', 'Phone: Not provided', '2026-01-23 20:34:31', '2026-01-23 20:34:31'),
(14, 'ORD-20260128212159-7B99A680', '8', 'Harper Wolf', 'domes@mailinator.com', 4999.99, 0.00, 4999.99, 'cash', 'pending', 'processing', 'Repellendus Volupta', 'Phone: Not provided', '2026-01-28 21:21:59', '2026-01-28 21:21:59');

-- --------------------------------------------------------

--
-- Table structure for table `sale_products`
--

CREATE TABLE `sale_products` (
  `id` int(11) NOT NULL,
  `sale_id` int(11) NOT NULL,
  `product_id` varchar(50) NOT NULL,
  `product_name` varchar(200) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `quantity` int(11) NOT NULL,
  `total_price` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `sale_products`
--

INSERT INTO `sale_products` (`id`, `sale_id`, `product_id`, `product_name`, `unit_price`, `quantity`, `total_price`, `created_at`) VALUES
(1, 1, '2', 'Party Sparkle Gown', 4999.00, 1, 4999.00, '2026-01-16 19:15:45'),
(2, 1, '4', 'Winter Wool Dress', 3499.00, 1, 3499.00, '2026-01-16 19:15:45'),
(3, 2, '1', 'Summer Floral Dress', 2499.00, 1, 2499.00, '2026-01-17 17:39:20'),
(4, 2, '2', 'Party Sparkle Gown', 4999.00, 1, 4999.00, '2026-01-17 17:39:20'),
(5, 3, '3', 'Ex et libero sit vo', 11.00, 1, 11.00, '2026-01-21 13:05:05'),
(6, 4, '3', 'Ex et libero sit vo', 11000.00, 3, 33000.00, '2026-01-21 13:06:54'),
(7, 5, '2', 'Blue Casual Dress', 4999.99, 1, 4999.99, '2026-01-21 13:25:48'),
(8, 6, '2', 'Blue Casual Dress', 4999.99, 1, 4999.99, '2026-01-22 16:43:30'),
(9, 7, '1', 'Red Evening Gown', 12999.99, 1, 12999.99, '2026-01-22 17:31:50'),
(10, 8, '3', 'Ex et libero sit vo', 11000.00, 3, 33000.00, '2026-01-22 18:01:02'),
(14, 12, '1', 'Red Evening Gown', 12999.99, 1, 12999.99, '2026-01-23 08:50:15'),
(15, 13, '1', 'Red Evening Gown', 12999.99, 5, 64999.95, '2026-01-23 20:34:31'),
(16, 14, '2', 'Blue Casual Dress', 4999.99, 1, 4999.99, '2026-01-28 21:21:59');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','marketing','sales') NOT NULL,
  `company_id` int(11) DEFAULT NULL,
  `full_name` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `last_login` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role`, `company_id`, `full_name`, `is_active`, `last_login`, `created_at`, `updated_at`) VALUES
(1, 'admin', 'admin@dressmarket.com', '$2y$10$0ehrAAxQivexOeghIER/du79CtqW4Ds6QTHBzR/5fnxQD8Lk6zZyO', 'admin', NULL, 'System Administrator', 1, '2026-01-28 21:58:33', '2026-01-16 21:46:52', '2026-01-28 21:58:33'),
(2, 'aurora_marketing', 'marketing@aurora.com', '$2y$10$0ehrAAxQivexOeghIER/du79CtqW4Ds6QTHBzR/5fnxQD8Lk6zZyO', 'marketing', 1, 'Aurora Marketing Manager', 1, '2026-01-28 21:43:34', '2026-01-16 21:46:52', '2026-01-28 21:43:34'),
(3, 'vibe_marketing', 'marketing@vibe.com', '$2y$10$0ehrAAxQivexOeghIER/du79CtqW4Ds6QTHBzR/5fnxQD8Lk6zZyO', 'marketing', 2, 'Vibe Marketing Executive', 1, '2026-01-22 18:25:50', '2026-01-16 21:46:52', '2026-01-22 18:25:50'),
(4, 'silk_marketing', 'marketing@silk.com', '$2y$10$0ehrAAxQivexOeghIER/du79CtqW4Ds6QTHBzR/5fnxQD8Lk6zZyO', 'marketing', 3, 'Silk Marketing Coordinator', 1, '2026-01-22 21:41:35', '2026-01-16 21:46:52', '2026-01-22 21:41:35'),
(5, 'Hajeepana', 'hajee@aurora.com', '$2b$12$JOAgFy2jvSPg0Zkv1SIYguypa/a6BdXW0WnzC0eCKAmozZv7moVt.', 'marketing', 1, 'Hajeepana Sivanesan', 1, NULL, '2026-01-23 08:16:34', '2026-01-23 08:16:34');

-- --------------------------------------------------------

--
-- Table structure for table `wishlist`
--

CREATE TABLE `wishlist` (
  `id` int(11) NOT NULL,
  `customer_id` int(11) NOT NULL,
  `dress_id` int(11) NOT NULL,
  `added_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `cart`
--
ALTER TABLE `cart`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_cart_item` (`customer_id`,`dress_id`),
  ADD KEY `dress_id` (`dress_id`);

--
-- Indexes for table `companies`
--
ALTER TABLE `companies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_email` (`email`);

--
-- Indexes for table `dresses`
--
ALTER TABLE `dresses`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `company` (`company`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `order_number` (`order_number`),
  ADD KEY `customer_id` (`customer_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `dress_id` (`dress_id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sale_id` (`sale_id`);

--
-- Indexes for table `sales`
--
ALTER TABLE `sales`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `order_id` (`order_id`);

--
-- Indexes for table `sale_products`
--
ALTER TABLE `sale_products`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sale_id` (`sale_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_users_company` (`company_id`);

--
-- Indexes for table `wishlist`
--
ALTER TABLE `wishlist`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_wishlist_item` (`customer_id`,`dress_id`),
  ADD KEY `dress_id` (`dress_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `cart`
--
ALTER TABLE `cart`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `companies`
--
ALTER TABLE `companies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `dresses`
--
ALTER TABLE `dresses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `sales`
--
ALTER TABLE `sales`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `sale_products`
--
ALTER TABLE `sale_products`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `wishlist`
--
ALTER TABLE `wishlist`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `cart`
--
ALTER TABLE `cart`
  ADD CONSTRAINT `cart_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `cart_ibfk_2` FOREIGN KEY (`dress_id`) REFERENCES `dresses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notifications_company` FOREIGN KEY (`company`) REFERENCES `companies` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`);

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  ADD CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`dress_id`) REFERENCES `dresses` (`id`);

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sale_products`
--
ALTER TABLE `sale_products`
  ADD CONSTRAINT `sale_products_ibfk_1` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `wishlist`
--
ALTER TABLE `wishlist`
  ADD CONSTRAINT `wishlist_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `wishlist_ibfk_2` FOREIGN KEY (`dress_id`) REFERENCES `dresses` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
