import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const DYNAMO_SCHEMA = `Users Table
  Partition Key : email (String)
  Attributes    : user_id, name, password_hash, city, created_at

Movies Table
  Partition Key : movie_id (String)
  Attributes    : title, genre, location, theater_name, showtimes[], base_price

Bookings Table
  Partition Key : booking_id (String)
  GSI           : user_email-index (Partition Key: user_email)
  Attributes    : movie_id, showtime_id, seats[], total_amount, status, created_at`;

const IAM_POLICY = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "MovieMagicDynamoDBAccess",
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:Query",
        "dynamodb:Scan"
      ],
      "Resource": [
        "arn:aws:dynamodb:us-east-1:*:table/Users",
        "arn:aws:dynamodb:us-east-1:*:table/Movies",
        "arn:aws:dynamodb:us-east-1:*:table/Bookings",
        "arn:aws:dynamodb:us-east-1:*:table/Bookings/index/*"
      ]
    },
    {
      "Sid": "MovieMagicSNSPublish",
      "Effect": "Allow",
      "Action": "sns:Publish",
      "Resource": "arn:aws:sns:us-east-1:*:MovieMagicConfirmations"
    }
  ]
}`;

const FLASK_SNS_SNIPPET = `import boto3
from flask import Flask, request, jsonify

app = Flask(__name__)
dynamodb = boto3.resource("dynamodb", region_name="us-east-1")
sns = boto3.client("sns", region_name="us-east-1")

SNS_TOPIC_ARN = "arn:aws:sns:us-east-1:123456789012:MovieMagicConfirmations"

def send_booking_confirmation(booking):
    message = (
        f"Booking Confirmed: {booking['booking_id']}\\n"
        f"Movie: {booking['movie_title']}\\n"
        f"Showtime: {booking['showtime']} ({booking['location']})\\n"
        f"Seats: {', '.join(booking['seats'])}\\n"
        f"Total Paid: \${booking['total_amount']:.2f}"
    )
    sns.publish(
        TopicArn=SNS_TOPIC_ARN,
        Subject=f"Movie Magic Ticket Confirmation - {booking['booking_id']}",
        Message=message,
    )`;

const NGINX_GUNICORN_SNIPPET = `# 1. Launch Flask app with Gunicorn on EC2
gunicorn --workers 3 --bind 127.0.0.1:8000 wsgi:app

# 2. /etc/nginx/sites-available/moviemagic
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}`;

function CodeBlock({ title, code }: { title: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="bg-[#0B0D12] border border-white/10 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-4">
        <span className="text-xs font-medium text-[#D1D5DB]">{title}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-[#D1D5DB] overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function ArchitectureView() {
  const stackLayers = [
    {
      step: '01. Edge & Reverse Proxy',
      service: 'Nginx on Amazon EC2',
      detail:
        'Terminates HTTP traffic on port 80/443 and forwards requests cleanly to Gunicorn worker processes.',
    },
    {
      step: '02. Application Tier',
      service: 'Flask + boto3 + Gunicorn',
      detail:
        'Serves user auth, location/genre search, seat locking, and booking endpoints using EC2 instance credentials.',
    },
    {
      step: '03. NoSQL Persistence',
      service: 'Amazon DynamoDB',
      detail:
        'Stores Users, Movies, and Bookings tables with low-latency key lookups and secondary email indexing.',
    },
    {
      step: '04. Confirmation & Security',
      service: 'Amazon SNS & IAM Role',
      detail:
        'Publishes instant booking confirmation emails via SNS using a least-privilege IAM Role attached to EC2.',
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
      <div className="pb-6 border-b border-white/10 max-w-3xl">
        <h1 className="font-display text-3xl font-bold text-white">
          Cloud Architecture &amp; Deployment Reference
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-2 leading-relaxed">
          Reference blueprint for deploying Movie Magic on AWS using Flask, boto3, Amazon EC2,
          DynamoDB, Amazon SNS, IAM least-privilege roles, Gunicorn, and Nginx.
        </p>
      </div>

      {/* 4-Layer Architecture Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stackLayers.map((layer) => (
          <div
            key={layer.step}
            className="p-5 bg-[#141821] border border-white/10 rounded-xl space-y-2"
          >
            <p className="text-xs font-medium text-[#9CA3AF]">{layer.step}</p>
            <h2 className="font-display text-lg font-semibold text-white">
              {layer.service}
            </h2>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">{layer.detail}</p>
          </div>
        ))}
      </div>

      {/* Reference Snippets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CodeBlock title="Amazon DynamoDB Table Design" code={DYNAMO_SCHEMA} />
        <CodeBlock title="Least-Privilege EC2 IAM Role Policy" code={IAM_POLICY} />
        <CodeBlock title="Flask + boto3 SNS Email Confirmation" code={FLASK_SNS_SNIPPET} />
        <CodeBlock title="Gunicorn & Nginx Production Config" code={NGINX_GUNICORN_SNIPPET} />
      </div>
    </section>
  );
}
